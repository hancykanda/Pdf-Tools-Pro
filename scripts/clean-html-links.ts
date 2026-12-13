import { prisma } from '../src/lib/prisma';

async function main(){
 const rows=await prisma.resource.findMany({where:{contentHtml:{not:null}},select:{id:true,contentHtml:true}});
 let changed=0, driveTotal=0;
 for(const r of rows){
  let html=r.contentHtml||'';
  if(!html) continue;
  // Drive links -> internal download if we host the PDF, else plain text
  const ids=[...new Set([...html.matchAll(/drive\.google\.com\/file\/d\/([\w-]+)/g)].map(m=>m[1]))];
  driveTotal+=ids.length;
  for(const did of ids){
   const hosted=await prisma.resource.findFirst({where:{sourceUrl:`gdrive:${did}`},select:{id:true}});
   const href=hosted?`/api/public/resources/download?id=${hosted.id}`:'#';
   html=html.replace(new RegExp(`href="https?://drive\\.google\\.com/file/d/${did}[^"]*"`,'g'),`href="${href}"`);
   if(!hosted){
    // make it non-clickable: remove href and mark as unavailable text
    html=html.replace(new RegExp(`<a href="#"`,'g'),'<span').replace(new RegExp(`</a>(?=[^<]*(?:download|Download|PDF|PDF))`,'g'),'</span>');
   }
  }
  // strip all other external links (wazaelimu, ndevu, etc.)
  html=html.replace(/<a\s+href="https?:\/\/[^"]+"[^>]*>/g,'<span>').replace(/<\/a>/g,'</span>');
  // remove leftover # links
  html=html.replace(/<a href="#">/g,'<span>');
  if(html!==r.contentHtml){ await prisma.resource.update({where:{id:r.id},data:{contentHtml:html}}); changed++; }
 }
 console.log({changed,driveTotal});
 await prisma.$disconnect();
}
main().catch(e=>{console.error(e);process.exit(1)});
