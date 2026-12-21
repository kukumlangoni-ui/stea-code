// Exact, allowlisted authored defaults. No eval, HTML insertion or arbitrary source edits.
const single = (value, literal, field = 'text', maxLength = 24) => ({fields:[{label:'Demo text',value,maxLength}], tokens:[{literal, value:({values})=>js(values[0]), field}]});
const js = (value) => JSON.stringify(value).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const markup = (value) => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const text = (value, literal, maxLength) => single(value,literal,'text',maxLength);
const studio=(value,number=false)=>({studio:true,fields:[{label:number?'Target number':'Demo text',value,maxLength:number?9:24,number}],tokens:[
 {literal:'value="'+value+'"',value:({values})=>'value="'+markup(values[0])+'"',raw:true},
 {literal:'placeholder="'+value+'"',value:({values})=>'placeholder="'+markup(values[0])+'"',raw:true},
]});
export const TEXT_EFFECTS = {
 'marker-sweep':studio('Make it count.'),
 'elastic-typography':studio('Make it move.'),
 'rolling-numbers':studio('2481',true),
 'letter-fold':studio('Unfold ideas.'),
 'animated-underline':studio('Stay curious.'),
 'typewriter-cursor':studio('Ideas in motion.'),
 'blurtext-word-reveal-headline':text("Isn't this so cool?!",'text: "Isn\'t this so cool?!"',44),
 'countup-animated-number':{fields:[{label:'Target number',value:'100',number:true,maxLength:9},{label:'Caption',value:'Users Online',maxLength:25}],tokens:[
 {literal:'to: 100,',value:({values})=>'to: '+String(Number(values[0]))+',',raw:true},
 {literal:'>Users Online</span>',value:({values})=>'>'+markup(values[1])+'</span>',raw:true}]},
 'decryptedtext-long-sentence-scramble':text('Decrypting the future of interface design',"text: 'Decrypting the future of interface design'",60),
 'depthtext-3d-extruded-wordmark':text('Ascend',"text: 'Ascend'",10),
 'echotext-motion-echo-trails':text('STEA CODE',"text: 'STEA CODE'",14),
 'fuzzytext-404-not-found':{fields:[{label:'First line',value:'404',maxLength:10},{label:'Second line',value:'not found',maxLength:20}],tokens:[
 {literal:"line1: '404'",value:({values})=>js(values[0]),field:'line1'},
 {literal:"line2: 'not found'",value:({values})=>js(values[1]),field:'line2'},
 {literal:'aria-label="404 not found"',value:({values})=>'aria-label="'+markup(values.join(' '))+'"',raw:true}]},
 'glitchtext-rgb-split':{fields:[{label:'Demo text',value:'STEA CODE',maxLength:16}],tokens:[
 {literal:'data-text="STEA CODE"',value:({values})=>'data-text="'+markup(values[0])+'"',raw:true},
 {literal:'aria-label="STEA CODE"',value:({values})=>'aria-label="'+markup(values[0])+'"',raw:true},
 {literal:'>STEA CODE</div>',value:({values})=>'>'+markup(values[0])+'</div>',raw:true}]},
 'particletext-scatter-reform':{...text('STEA CODE',"text: 'STEA CODE'",18),tokens:[...text('STEA CODE',"text: 'STEA CODE'",18).tokens,{literal:'aria-label="STEA CODE"',value:({values})=>'aria-label="'+markup(values[0])+'"',raw:true},{literal:'>STEA CODE</span>',value:({values})=>'>'+markup(values[0])+'</span>',raw:true}]},
 'scrollvelocity-edge-to-edge-marquee':{fields:[{label:'First line',value:'STEA CODE',maxLength:30},{label:'Second line',value:'BUILD FASTER',maxLength:30}],tokens:[
 {literal:"texts: ['STEA CODE', 'BUILD FASTER']",value:({values})=>js(values),field:'texts'},
 {literal:'aria-label="STEA CODE — BUILD FASTER"',value:({values})=>'aria-label="'+markup(values.join(' — '))+'"',raw:true}]},
 'shuffle-letter-scramble-reveal':text('STEA CODE',"text: 'STEA CODE'",16),
 'split-flap-text-airport-board-wordmark':{fields:[{label:'Board text',value:'LAUNCH READY',maxLength:12},{label:'Alternate text',value:'SYNC ONLINE',maxLength:12}],tokens:[
 {literal:"words: ['LAUNCH READY', 'SYNC ONLINE', 'SIGNAL LIVE']",value:({values})=>js([values[0],values[1]]),field:'words'}]},
 'splittext-character-stagger-reveal':text('Hello, world!',"text: 'Hello, world!'",25),
 'techtext-interactive-vector-wordmark':text('TECH TEXT',"text: 'TECH TEXT'",20),
 'truefocus-focus-frame-reveal':single('True Focus',"sentence: 'True Focus'",'sentence',30),
 'warptext-glass-refraction-headline':{...text('Bend the moment',"text: 'Bend the moment'",36),tokens:[...text('Bend the moment',"text: 'Bend the moment'",36).tokens,{literal:'aria-label="Bend the moment"',value:({values})=>'aria-label="'+markup(values[0])+'"',raw:true}]},
};
export const textEffectConfig=(id)=>Object.hasOwn(TEXT_EFFECTS,id)?TEXT_EFFECTS[id]:null;
export function validateTextEffect(id,raw){
 const config=textEffectConfig(id);
 if(!config||!Array.isArray(raw)||raw.length!==config.fields.length)return null;
 const trimmed=raw.map((item,i)=>{const f=config.fields[i];const value=String(item).trim();return value&&value.length<=f.maxLength&&(!f.number||/^\d+$/.test(value))?value:null;});
 return trimmed.every(v=>v!==null)?trimmed:null;
}
export function customizeTextEffect(id,source,raw){
 const config=textEffectConfig(id),values=validateTextEffect(id,raw);
 if(!config||!values||typeof source!=='string')return source;
 // Require every target exactly once in the original source, fail closed on drift.
 if(config.tokens.some(({literal})=>source.split(literal).length!==2))return source;
 const replacementMap=new Map(config.tokens.map(t=>[t.literal,t.raw?t.value({values}):t.field+': '+t.value({values})]));
 const pattern=new RegExp([...replacementMap.keys()].map(s=>s.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&')).join('|'),'g');
 const changed=source.replace(pattern,match=>replacementMap.get(match));
 // Preserve authored sizing for the default and normal short phrases. Bound longer
 // custom one-line text to the existing 600px artboard without changing motion.
 const fitSelectors={
  'countup-animated-number':'.count-up-text',
  'depthtext-3d-extruded-wordmark':'.depth-text__face,.depth-text__layer',
  'echotext-motion-echo-trails':'.echo-text',
  'glitchtext-rgb-split':'.glitch',
  'shuffle-letter-scramble-reveal':'.shuffle-parent',
  'truefocus-focus-frame-reveal':'.focus-word',
 };
 const selector=fitSelectors[id];
 const widthValue=id==='countup-animated-number'?Number(values[0]).toLocaleString('en-US'):id==='truefocus-focus-frame-reveal'?values[0].split(' ').sort((a,b)=>b.length-a.length)[0]:values[0];
 if(!selector||widthValue.length<=config.fields[0].value.length)return changed;
 const maxPx=Math.floor((id==='echotext-motion-echo-trails'?430:500)/Math.max(1,Array.from(widthValue).length));
 return changed.replace('</head>', '<style>'+selector+'{font-size:'+maxPx+'px!important}</style></head>');

}
export function hideStudioControls(id,source){
 const config=textEffectConfig(id);
 if(!config?.studio||!source.includes('class="actions"')||!source.includes('</head>'))return source;
 return source.replace('</head>','<style>.actions{display:none!important}</style></head>');
}
export function usableStaticTextSource(id,source){
 const config=textEffectConfig(id);
 if(!config)return true;
 if(id==='glitchtext-rgb-split')return /data-text="[^"]+"[\s\S]*?>[^<]+<\/div>/.test(source);
 // Six new standalone effects support static markup already; only supply a
 // generic readable fallback for an older payload with an empty heading.
 if(config.studio)return /role="heading" aria-level="1">[^<]+</.test(source);
 return false;
}
export function staticTextEffect(id,raw){
 const values=validateTextEffect(id,raw)||textEffectConfig(id)?.fields.map(f=>f.value);
 if(!values)return '';
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#f7f6f2;color:#20201f;font-family:system-ui,sans-serif}main{display:grid;place-content:center;min-height:100%;padding:20px;text-align:center;overflow-wrap:anywhere;font-size:clamp(24px,7vw,56px);font-weight:800}small{font-size:.45em;font-weight:600;margin-top:.5em}</style><main>'+markup(values[0])+(values[1]?'<small>'+markup(values[1])+'</small>':'')+'</main></html>';
}
