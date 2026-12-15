import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { build } from "esbuild";
import { FormData, convertV4MiniflareOptions, Miniflare, Response as WorkerResponse } from "miniflare";

// Wrangler's local runtime only. All bindings are ephemeral, all outbound requests intercepted.
test("migrate existing account, sign in, upload and publish through workerd", async (t) => {
  const dir = import.meta.dirname;
  const built = await build({entryPoints:[dir+"/src/index.ts"], bundle:true, format:"esm", write:false});
  const email = "fixture@example.invalid";
  const password = crypto.randomUUID();
  let code;
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules:true, script:built.outputFiles[0].text, compatibilityDate:"2024-09-01",
    d1Databases:["DB"], r2Buckets:["STEA_BUCKET"], kvNamespaces:["LOCAL_ONLY"],
    bindings:{ STAFF_BOOTSTRAP_EMAIL:email, STAFF_BOOTSTRAP_PASSWORD:password, RESEND_API_KEY:"fixture",
      R2_ACCOUNT_ID:"fixture", R2_ACCESS_KEY_ID:"test-only", R2_SECRET_ACCESS_KEY:crypto.randomUUID(), R2_BUCKET_NAME:"local" },
    outboundService:async req => {
      if (new URL(req.url).hostname === "api.resend.com") {
        code = (await req.json()).text.match(/\d{6}/)[0];
        return WorkerResponse.json({});
      }
      return new WorkerResponse(null,{status:403});
    }
  }));
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  const apply = async file => {
    const parts = readFileSync(dir+"/"+file,"utf8").replace(/--.*/g,"").split(";").map(x=>x.trim()).filter(Boolean);
    await db.batch(parts.map(x=>db.prepare(x)));
  };
  await apply("schema.sql");
  for (const file of readdirSync(dir+"/migrations").sort()) {
    if (/^(001|002|003|005|009|010|011|014|015)_/.test(file)) await apply("migrations/"+file);
  }
  await db.prepare("INSERT INTO users(id,email,createdAt) VALUES('existing',?,?)").bind(email,new Date().toISOString()).run();
  const before = await db.prepare("SELECT * FROM users").all();
  const migration = "migrations/016_otp_attempts.sql";
  await apply(migration);
  assert.deepEqual((await db.prepare("SELECT * FROM users").all()).results,before.results);
  await assert.rejects(apply(migration), /duplicate column/i);
  const call = async (path,method="GET",data,headers={},status=200) => {
    const res = await mf.dispatchFetch("https://local.invalid/api/"+path, {
      method,headers,redirect:"manual",body:data instanceof FormData ? data : JSON.stringify(data)
    });
    assert.equal(res.status,status,path+" status "+res.status);
    return res;
  };
  await call("auth/send-code","POST",{email});
  assert.ok(code);
  const login = await call("auth/verify-code","POST",{email,code});
  const cookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal((await (await call("auth/me","GET",undefined,{cookie})).json()).user.id,"existing");
  await db.prepare("UPDATE sessions SET expires_at='2000-01-01T00:00:00.000Z'").run();
  assert.equal((await (await call("auth/me","GET",undefined,{cookie})).json()).user,null);
  const newEmail = "reader@example.invalid";
  const register = async () => {
    code = undefined;
    await call("auth/send-code","POST",{email:newEmail});
    assert.ok(code);
    const result = await call("auth/verify-code","POST",{email:newEmail,code});
    await call("auth/verify-code","POST",{email:newEmail,code},{},401);
    return result.headers.get("set-cookie").split(";")[0];
  };
  const first = await register();
  const reader = async token => (await (await call("auth/me","GET",undefined,{cookie:token})).json()).user;
  const account = await reader(first);
  assert.equal(account.email,newEmail);
  await db.prepare("UPDATE verification_codes SET created_at='2000-01-01T00:00:00.000Z' WHERE email=?").bind(newEmail).run();
  const second = await register();
  assert.notEqual(first,second);
  assert.equal((await reader(second)).id,account.id);
  const logout = await call("auth/logout","GET",undefined,{cookie:first},302);
  assert.match(logout.headers.get("set-cookie"), /Max-Age=0/);
  assert.equal(await reader(first),null);
  assert.equal((await reader(second)).id,account.id);
  const {token} = await (await call("stea-code/staff/login","POST",{email,password})).json();
  const headers = {Authorization:"Bearer "+token};
  const admin="admin/stea-code/products";
  const home=async ()=>(await (await call("stea-code/catalog?scope=homepage&search=Indigo")).json()).products;
  await call(admin,"POST",{id:"indigo",titleEn:"Indigo",homepageVisible:true,status:"draft"},headers,201);
  assert.equal((await home()).length,0);
  const item = "stea-code/products/indigo";
  const assertPrivate = async () => {
    for (const suffix of ["","/preview","/free-content","/download"]) {
      await call(item+suffix,"GET",undefined,{cookie:second},404);
    }
  };
  await assertPrivate();
  const markup = "<!doctype html><button>Indigo fixture</button>";
  await call(admin+"/indigo/preview","PUT",{fullDocument:markup,runtime:"html",enabled:true},headers);
  const media = new FormData();
  const poster = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=","base64");
  media.set("poster",new Blob([poster],{type:"image/png"}),"poster.png");
  const uploadedMedia = await (await call(admin+"/indigo/preview/upload","POST",media,headers)).json();
  const form = new FormData();
  form.set("package",new Blob(["fixture"],{type:"application/zip"}),"sample.zip");
  const uploaded = await (await call(admin+"/indigo/package/upload","POST",form,headers)).json();
  const bucket = await mf.getR2Bucket("STEA_BUCKET");
  assert.equal(await (await bucket.get(uploaded.key)).text(),"fixture");
  assert.deepEqual(Buffer.from(await (await bucket.get(uploadedMedia.poster.key)).arrayBuffer()),poster);
  await call(admin+"/indigo","PATCH",{status:"published"},headers);
  assert.equal((await home())[0].id,"indigo");
  const read = async path => (await (await call(path)).json());
  assert.equal((await read(item)).product.titleEn,"Indigo");
  assert.equal((await read(item+"/preview")).preview.fullDocument,markup);
  assert.equal((await read(item+"/free-content")).product.files[0].content,markup);
  await call(item+"/download","GET",undefined,{},401);
  const download = await call(item+"/download","GET",undefined,{cookie:second},302);
  const url = new URL(download.headers.get("location"));
  assert.equal(url.hostname,"fixture.r2.cloudflarestorage.com");
  assert.equal(url.pathname,"/local/"+uploaded.key);
  assert.equal(url.searchParams.get("X-Amz-Expires"),"300");
  assert.match(url.searchParams.get("X-Amz-Signature"),/^[a-f0-9]{64}$/);
  await call("stea-code/products/indigo/view","POST",{});
  assert.equal((await home())[0].views,1);
  await call(admin+"/indigo","PATCH",{status:"draft"},headers);
  assert.equal((await home()).length,0);
  await assertPrivate();
  await call(admin+"/indigo","PATCH",{titleEn:"Indigo revised"},headers);
  await call(admin+"/indigo","PATCH",{status:"published"},headers);
  assert.equal((await home())[0].titleEn,"Indigo revised");
  assert.equal((await read(item)).product.titleEn,"Indigo revised");
});
