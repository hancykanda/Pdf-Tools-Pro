import { prisma } from '../src/lib/prisma';
async function main(){
 const rows=await prisma.resource.findMany({where:{category:'book_analysis'},select:{id:true,title:true}});
 let toBook=0,toNote=0,del=0,keep=0;
 for(const r of rows){
  const t=r.title.toLowerCase();
  if(/tie book|book pdf|book$|\bbook\b/i.test(t) && !/analysis|uchambuzi|uhakiki|\bpoem\b|\bnovel\b|\bplay\b|analysis of/i.test(t)){
   await prisma.resource.update({where:{id:r.id},data:{category:'book'}});toBook++;
  } else if(/notes|full notes|holiday package|guiding questions|all topics/i.test(t) && !/analysis|poem|novel|play|uchambuzi/i.test(t)){
   await prisma.resource.update({where:{id:r.id},data:{category:'note'}});toNote++;
  } else if(/midterm|mock|test|exam|pre necta|terminal/i.test(t)){
   await prisma.resource.delete({where:{id:r.id}});del++;
  } else keep++;
 }
 console.log({toBook,toNote,del,keep});
 const f=await prisma.resource.groupBy({by:['category'],_count:true});
 console.log(f.map(x=>x.category+':'+x._count).join(' '));
 await prisma.$disconnect();
}
main().catch(e=>{console.error(e);process.exit(1)});
