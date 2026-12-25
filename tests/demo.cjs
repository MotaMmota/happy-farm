// An isolated loopback copy. No files are read from the project data directory.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {fork}=require('node:child_process');
async function demo(premium=false){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'farm-local-'));
  const data=path.join(dir,'data');
  fs.mkdirSync(data);
  fs.cpSync('public',path.join(dir,'public'),{recursive:true});
  for(const name of ['stars.js','entitlements.js']) fs.copyFileSync(name,path.join(dir,name));
  const html=path.join(dir,'public','index.html');
  fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace(/<script src="https:\/\/telegram.org[^>]*><\/script>/,''));
  if(premium){
    const ledger=require('../entitlements').ledger(data);
    for(const k of ['peach','bundle']){
      const order=ledger.prepare('tg-17',k);
      ledger.confirm({message:{from:{id:17},successful_payment:{...order,telegram_payment_charge_id:'test-'+k}}});
    }
    const state=require('./play.cjs')(function(){
      setup(17); S.level=12; S.ownedPlots=8; S.coins=12000; S.wheatCollected=4;
      grantStarter(S); S.barn={sunflower:25,wheat:8,carrot:2,potato:3,milk:2}; S.updatedAt=Date.now();
      return S;
    });
    fs.writeFileSync(path.join(data,'players.json'),JSON.stringify({'tg-17':{name:'Демо',state}}));
  }
  let source=fs.readFileSync('server.js','utf8')
    .replace("server.listen(PORT, '0.0.0.0'", "server.listen(0, '127.0.0.1'")
    .replace('const hasIndex =','process.send(server.address().port); const hasIndex =');
  if(premium)source=source.replace("const uid = url.searchParams", "if (!url.searchParams.has('uid')) return {id:'tg-17',name:'Демо',demo:true};\n  const uid = url.searchParams");
  fs.writeFileSync(path.join(dir,'server.js'),source);
  const child=fork('server.js',[],{cwd:dir,env:{...process.env,BOT_TOKEN:'',STARS_WEBHOOK_SECRET:''},silent:true});
  child.stderr.pipe(process.stderr);
  const port=await new Promise((resolve,reject)=>{
    child.once('message',resolve); child.once('exit',()=>reject(Error('server stopped')));
  });
  return {child,base:'http://127.0.0.1:'+port,dir};
}
module.exports=demo;
if(require.main===module) demo(process.argv.includes('--premium')).then(({base,dir,child})=>{
  console.log('Локальное демо',base,'\nТестовые сохранения',dir);
  process.on('SIGINT',()=>child.kill());
});
