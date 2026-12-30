const PRODUCT_MAP = [
  { keys:["pet water fountain","dog water fountain","cat fountain"],name:"Pet water fountain",category:"pets",emoji:"🐾",cost:18,retail:39.99,query:"pet water fountain" },
  { keys:["magnetic wireless charger","wireless charger","magsafe charger"],name:"Magnetic wireless charger",category:"tech",emoji:"🔌",cost:14,retail:39,query:"magnetic wireless charger" },
  { keys:["insulated water bottle","tumbler","water bottle"],name:"Insulated drinkware",category:"home",emoji:"🥤",cost:18,retail:39.99,query:"insulated tumbler" },
  { keys:["car phone mount","phone mount"],name:"Car phone mount",category:"tech",emoji:"🚗",cost:8,retail:24.99,query:"car phone mount" },
  { keys:["packing cube","packing cubes"],name:"Packing cube set",category:"fashion",emoji:"🧳",cost:10,retail:29.99,query:"packing cube set" },
  { keys:["portable car vacuum","car vacuum"],name:"Portable car vacuum",category:"tech",emoji:"🚙",cost:22,retail:59.99,query:"portable car vacuum" },
  { keys:["milk frother","handheld frother"],name:"Handheld milk frother",category:"home",emoji:"☕",cost:7,retail:19.99,query:"handheld milk frother" },
  { keys:["scalp massager"],name:"Scalp massager",category:"fitness",emoji:"💆",cost:4,retail:16.99,query:"scalp massager" },
  { keys:["heatless curling","curling set"],name:"Heatless curling set",category:"fashion",emoji:"🎀",cost:6,retail:21.99,query:"heatless curling set" },
  { keys:["pet hair remover"],name:"Reusable pet hair remover",category:"pets",emoji:"🐶",cost:5,retail:18.99,query:"reusable pet hair remover" },
  { keys:["fairy lights","dorm lighting"],name:"Fairy light set",category:"home",emoji:"✨",cost:7,retail:22.99,query:"fairy light set" },
  { keys:["resistance band"],name:"Resistance band set",category:"fitness",emoji:"🏋️",cost:8,retail:24.99,query:"resistance band set" }
];

module.exports = async (req, res) => {
  res.setHeader("Cache-Control","s-maxage=900, stale-while-revalidate=1800");
  res.setHeader("Access-Control-Allow-Origin","*");
  if(req.method!=="GET") return res.status(405).json({error:"Method not allowed"});
  const geo=String(req.query?.geo||"US").toUpperCase();
  if(!/^[A-Z]{2}$/.test(geo)) return res.status(400).json({error:"Use a two-letter country code."});
  try{
    const response=await fetch("https://trends.google.com/trending/rss?geo="+encodeURIComponent(geo),{headers:{"User-Agent":"Mozilla/5.0 AUREX-Trends/1.0","Accept":"application/rss+xml,application/xml,text/xml"}});
    if(!response.ok) throw new Error("Google Trends returned "+response.status);
    const xml=await response.text();
    const blocks=xml.match(/<item[\\s\\S]*?<\\/item>/gi)||[];
    const raw=blocks.map(block=>{
      const get=tag=>{const m=block.match(new RegExp("<"+tag+"[^>]*>([\\s\\S]*?)<\\/"+tag+">","i"));return m?m[1].replace(/<!\\[CDATA\\[|\\]\\]>/g,"").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').trim():""};
      return {title:get("title"),traffic:get("ht:approx_traffic"),published:get("pubDate")};
    }).filter(x=>x.title);
    const matched=[];
    for(const item of raw){
      const title=item.title.toLowerCase();
      const product=PRODUCT_MAP.find(p=>p.keys.some(k=>title.includes(k)));
      if(product) matched.push({...product,trend:item.title,traffic:item.traffic||"Trending search",published:item.published});
    }
    return res.status(200).json({source:"Google Trends Trending Now RSS",geo,updatedAt:new Date().toISOString(),matched,rawCount:raw.length,notice:"Search interest is not sales volume. Product matches are only trend signals; verify demand, supplier pricing and margins independently."});
  }catch(error){
    console.error("AUREX product trends error",error);
    return res.status(502).json({error:"Live trend feed is temporarily unavailable.",detail:error.message});
  }
};
