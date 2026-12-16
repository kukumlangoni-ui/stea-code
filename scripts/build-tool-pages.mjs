import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { load } from "cheerio";
import { toolPages, toolSchema } from "../src/pages/stea-code/tools/toolPages.js";

const template = readFileSync("dist/index.html", "utf8");
let sitemap = readFileSync("dist/sitemap.xml", "utf8");
mkdirSync("dist/tools", { recursive:true });
for (const [path, page] of Object.entries(toolPages)) {
  const $ = load(template);
  const schema = toolSchema(path);
  $("html").attr("data-steacode-tool","true");
  $("title").text(page.title);
  $('link[rel="canonical"]').attr("href",schema.url);
  $('meta[name="description"]').attr("content",page.description);
  $('meta[name="keywords"], #seo-json-ld-static').remove();
  $('meta[property="og:site_name"]').attr("content","STEACODE");
  $('meta[property="og:url"]').attr("content",schema.url);
  for (const [key,value] of Object.entries({title:page.title,description:page.description,image:"https://steacode.com/stea-code-logo.png"})) {
    $(`meta[property="og:${key}"],meta[name="twitter:${key}"]`).attr("content", value);
  }
  $("head").append($("<script>").attr({type:"application/ld+json",id:"seo-page-json-ld"}).text(JSON.stringify(schema).replace(/</g,"\\u003c")));
  const main = $("<main>").appendTo($("#root").empty());
  $("<h1>").text(page.heading).appendTo(main);
  $("<p>").text(page.description).appendTo(main);
  $("<h2>").text(page.guide).appendTo(main);
  const list = $("<ol>").appendTo(main);
  for(const step of page.steps) $("<li>").text(step).appendTo(list);
  if (page.example) {
    $("<h3>").text(page.example.heading).appendTo(main);
    $("<p>").text(page.example.note).appendTo(main);
    $("<code>").text(page.example.code).appendTo($("<p>").appendTo(main));
    if (page.example.result) {
      $("<code>").text(page.example.result).appendTo($("<p>").text("Corrected JSON: ").appendTo(main));
    }
  }
  const nav = $("<nav>").attr("aria-label", "Related developer tools").appendTo(main);
  for(const [href,other] of Object.entries(toolPages)) {
    if(path!==href) nav.append($("<a>").attr("href",href).text(other.heading)," ");
  }
  writeFileSync("dist"+path+".html", $.html());
  if (!sitemap.includes("<loc>"+schema.url+"</loc>")) {
    sitemap=sitemap.replace("</urlset>",`  <url><loc>${schema.url}</loc></url>\n</urlset>`);
  }
}
writeFileSync("dist/sitemap.xml",sitemap);
