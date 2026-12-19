import {initializeApp} from "firebase/app";
import {getAuth,signInWithEmailAndPassword} from "firebase/auth";
import {getFirestore,collection,getDocs,getDoc,updateDoc,doc} from "firebase/firestore";
import TelegramBot from "node-telegram-bot-api";
const app=initializeApp({apiKey:"AIzaSyCaaFjlAhsDfyNY10DrpKZ_xT-QFaNkCdU",authDomain:"robotest-768dc.firebaseapp.com",projectId:"robotest-768dc",storageBucket:"robotest-768dc.firebasestorage.app",messagingSenderId:"315658960316",appId:"1:315658960316:web:2eebb8f0d2fa40bdb53fb9"});
const db=getFirestore(app),ref=doc(db,"settings","telegram");
await signInWithEmailAndPassword(getAuth(app),process.env.ADMIN_EMAIL,process.env.ADMIN_PASS);
const all=async n=>(await getDocs(collection(db,n))).docs.map(d=>({id:d.id,...d.data()}));
const api=(t,m,b)=>fetch(`https://api.telegram.org/bot${t}/${m}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)}).then(r=>r.json());
let bot=null,key="";

async function sync(){try{const s=await getDoc(ref);if(!s.exists())return;const d=s.data();if(!d.token||!d.webUrl)return;
 const k=d.token+"|"+d.webUrl;if(k===key)return;
 if(bot)await bot.stopPolling();key=k;bot=new TelegramBot(d.token,{polling:true});run(bot,d);
 if(!d.setupDone){ // birinchi faollashtirish
  const L=async(m,b)=>console.log(m,(await api(d.token,m,b)).ok);
  await L("setChatMenuButton",{menu_button:{type:"web_app",text:"Testlar",web_app:{url:d.webUrl}}});
  await L("setMyDescription",{description:"Toshloq tumani 40-maktab onlayn test tizimi. O'z bilimingizni onlayn sinab ko'ring!"});
  await L("setMyShortDescription",{short_description:"Toshloq tumani 40-maktab — onlayn test tizimi"});
  await updateDoc(ref,{setupDone:true})}
 console.log("Bot faollashdi")}catch(e){console.error(e.message)}}
setInterval(sync,15000);sync();

function run(bot,d){
 const banner=Buffer.from(d.banner,"base64");let fileId=null;
 const kb={inline_keyboard:[[{text:"📝 Testlarni ishlash",web_app:{url:d.webUrl}}],[{text:"📊 Umumiy natijalar",callback_data:"board"}]]};
 const cap="🏫 Toshloq tumani 40-maktab\nONLAYN TEST TIZIMI\n\nO'z bilimingizni onlayn sinab ko'ring!";
 bot.onText(/\/start/,async m=>{const r=await bot.sendPhoto(m.chat.id,fileId||banner,{caption:cap,reply_markup:kb},{filename:"banner.jpg",contentType:"image/jpeg"});fileId=fileId||r.photo.at(-1).file_id});
 bot.on("callback_query",async q=>{bot.answerCallbackQuery(q.id).catch(()=>{});if(q.data!=="board")return;
  const r=(await all("results")).sort((a,b)=>b.percent-a.percent).slice(0,20);
  bot.sendMessage(q.message.chat.id,r.length?"🏆 Umumiy natijalar (TOP 20):\n"+r.map((x,i)=>`${i+1}. ${x.studentName} (${x.className}) — ${x.subjectName}: ${x.percent}%`).join("\n"):"Hali natijalar yo'q.")});
}
