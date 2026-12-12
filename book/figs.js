// ===== 配图（SVG）· CreamViz 蓝紫色板，无绿色 =====
(function(){
const C={b:'#E8456B',l:'#4F8FCB',y:'#F5B041',p:'#8E7CC3',c:'#FF9F7F',r:'#D9363E',t:'#1F2937',m:'#6B7280',g:'#E6E8EC',bg:'#FDF1F4'};
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" font-weight="${o.fw||600}" fill="${o.c||C.t}" text-anchor="${o.a||'middle'}" font-family="Noto Sans SC,PingFang SC,Microsoft YaHei,sans-serif">${s}</text>`;
const R=(x,y,w,h,f,o={})=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx??10}" fill="${f}" ${o.s?`stroke="${o.s}" stroke-width="${o.sw||1.5}"`:''} ${o.op?`opacity="${o.op}"`:''}/>`;
const A=(x1,y1,x2,y2,c=C.m)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2" marker-end="url(#ah)"/>`;
const DEF=`<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.m}"/></marker>
<linearGradient id="gb" x1="0" x2="1"><stop offset="0" stop-color="#F0628A"/><stop offset="1" stop-color="#F7A6B9"/></linearGradient>
<linearGradient id="gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8456B" stop-opacity=".35"/><stop offset="1" stop-color="#E8456B" stop-opacity=".05"/></linearGradient></defs>`;
const S=(h,body)=>`<svg viewBox="0 0 720 ${h}" xmlns="http://www.w3.org/2000/svg" role="img">${DEF}${body}</svg>`;
const F={};
// 1 六层
F.layers=(()=>{const L=[['育人目标','想把孩子培养成什么样的人',C.b],['发展领域','在哪些方面培养',C.l],['阶段','什么时候做什么',C.y],['培养机制','具体怎么做：方法 + 场景',C.p],['证据','凭什么这么做：A/B/C/X',C.c],['护栏','什么绝对不能做',C.r]];
 let s='';L.forEach((x,i)=>{const y=14+i*52,w=640-i*36,X=(720-w)/2;s+=R(X,y,w,40,x[2],{op:.16})+R(X,y,6,40,x[2],{rx:3})+T(X+22,y+25,`${i+1}`,{a:'start',fw:900,c:x[2],fs:15})+T(X+44,y+25,x[0],{a:'start',fw:800,fs:14})+T(X+w-16,y+25,x[1],{a:'end',c:C.m,fs:12.5});});
 return S(330,s+T(360,326,'从上往下推：目标决定领域，领域分阶段，阶段落到方法，方法要有证据，全程守护栏',{c:C.m,fs:12,fw:500}));})();
// 2 你来我往
F.serve=(()=>{const N=[['孩子发球','看、指、咿呀、哭',C.b],['大人注意','停下手里的事',C.l],['接球回应','眼神、表情、话语',C.p],['说出来','给他关注的东西命名',C.y],['等待','数到 5，让他回应',C.c]];
 const cx=360,cy=170,r=118;let s=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.g}" stroke-width="2" stroke-dasharray="6 6"/>`+T(cx,cy-6,'你来我往',{fw:900,fs:18,c:C.b})+T(cx,cy+16,'一次互动 = 一个来回',{c:C.m,fs:12});
 N.forEach((n,i)=>{const a=-Math.PI/2+i*2*Math.PI/5,x=cx+Math.cos(a)*r*1.55,y=cy+Math.sin(a)*r*1.12;s+=R(x-78,y-26,156,52,'#fff',{s:n[2],sw:2})+T(x,y-4,`${i+1} ${n[0]}`,{fw:800,c:n[2]})+T(x,y+15,n[1],{fs:11.5,c:C.m,fw:500});});
 return S(345,s);})();
// 3 生态系统
F.eco=(()=>{const L=[['时间系统：搬家、二胎、父母换工作',C.g,165],['宏系统：文化、政策、社会价值观',C.p,135],['外系统：父母工作压力、社区资源',C.c,105],['中间系统：家园沟通、爸妈和祖辈是否一致',C.y,76],['微系统：家庭、幼儿园/学校、同伴',C.l,48]];
 let s='';L.forEach(([t,c,r],i)=>{s+=`<circle cx="200" cy="185" r="${r}" fill="${c}" fill-opacity="${.12+i*.05}" stroke="${c}" stroke-width="1.5"/>`;const y=40+i*56;s+=`<circle cx="400" cy="${y-5}" r="7" fill="${c}"/>`+T(416,y,t,{a:'start',fs:13});});
 return S(370,s+`<circle cx="200" cy="185" r="22" fill="url(#gb)"/>`+T(200,190,'孩子',{c:'#fff',fw:900})+T(410,330,'越靠里，影响越直接；层与层之间互相影响',{a:'start',c:C.m,fs:12,fw:500}));})();
// 4 四象限
F.quad=(()=>{let s=A(80,320,680,320)+A(80,320,80,20)+T(680,345,'温暖 / 回应 →',{a:'end',c:C.m})+`<text x="56" y="170" font-size="13" fill="${C.m}" transform="rotate(-90 56 170)" text-anchor="middle" font-weight="600">规则 / 要求 →</text>`;
 const Q=[[90,30,'专制型','规则高 · 温暖低','顺从但焦虑，或反叛',C.c],[385,30,'权威型 ★','规则高 · 温暖高','整体结果最好',C.b],[90,180,'忽视型','规则低 · 温暖低','各方面结果最差',C.r],[385,180,'溺爱型','规则低 · 温暖高','自控力较差',C.y]];
 Q.forEach(([x,y,n,a,b,c])=>{s+=R(x,y,285,130,c,{op:n.includes('★')?.22:.12})+(n.includes('★')?R(x,y,285,130,'none',{s:c,sw:2.5}):'')+T(x+142,y+50,n,{fw:900,fs:18,c})+T(x+142,y+76,a,{c:C.m,fs:12.5})+T(x+142,y+100,b,{fs:13});});
 return S(355,s);})();
// 5 主导权移交
F.hand=(()=>{const P=[[0,95],[1,85],[2,70],[3,50],[4,25]],X=i=>110+i*130,Y=v=>40+(100-v)*2.4;
 const line=P.map(([i,v])=>`${X(i)},${Y(v)}`).join(' ');let s=`<polygon points="${X(0)},${Y(100)} ${line} ${X(4)},${Y(100)}" fill="${C.b}" fill-opacity=".18"/><polygon points="${X(0)},${Y(0)} ${line} ${X(4)},${Y(0)}" fill="${C.l}" fill-opacity=".25"/>`;
 s+=`<polyline points="${line}" fill="none" stroke="${C.b}" stroke-width="3"/>`;const lab=['0–1 岁','1–3 岁','3–6 岁','6–12 岁','12–18 岁'],role=['照顾者','守护者','引导者','教练','顾问'];
 P.forEach(([i,v])=>{s+=`<circle cx="${X(i)}" cy="${Y(v)}" r="6" fill="#fff" stroke="${C.b}" stroke-width="3"/>`+T(X(i),Y(v)-12,`${v} : ${100-v}`,{fw:800,fs:12.5,c:C.b})+T(X(i),290,lab[i],{fw:800})+T(X(i),310,role[i],{c:C.m,fs:12});});
 return S(330,s+T(150,Y(100)+26,'父母主导的部分',{a:'start',fw:800,c:C.b})+T(640,Y(0)-10,'孩子主导的部分',{a:'end',fw:800,c:'#3B74AD'})+`<line x1="60" y1="${Y(0)}" x2="680" y2="${Y(0)}" stroke="${C.g}"/>`);})();
// 6 七方法
F.seven=(()=>{let s='';s+=`<polygon points="360,20 470,110 250,110" fill="${C.r}" fill-opacity=".18" stroke="${C.r}"/>`+T(360,75,'纠正',{fw:900,c:C.r})+T(360,95,'6 规则与后果',{fs:11.5});
 s+=`<polygon points="250,118 470,118 560,208 160,208" fill="${C.y}" fill-opacity=".22" stroke="${C.y}"/>`+T(360,155,'引导：让好行为变多',{fw:900,c:'#b06000'})+T(360,180,'4 描述性鼓励　·　5 有效指令与有限选择',{fs:12});
 s+=`<polygon points="160,216 560,216 650,306 70,306" fill="${C.b}" fill-opacity=".16" stroke="${C.b}"/>`+T(360,252,'连接：打地基（用得最多）',{fw:900,c:C.b})+T(360,278,'1 你来我往　·　2 情绪辅导　·　3 专属陪伴时间',{fs:12});
 s+=R(560,30,150,80,C.p,{op:.14})+T(635,62,'成长',{fw:900,c:C.p})+T(635,84,'7 支架与执行功能',{fs:11.5})+A(560,90,500,150,C.p);
 return S(320,s);})();
// 7 情绪辅导
F.emo=(()=>{const N=[['觉察','情绪还小时就注意到'],['看作机会','亲近和教的时机'],['倾听认可','蹲下来，听他说'],['命名','生气？失望？嫉妒？'],['设限 + 想办法','行为有界限，一起解决']],col=[C.b,C.l,C.p,C.y,C.c];
 let s='';N.forEach((n,i)=>{const x=10+i*142;s+=`<polygon points="${x},30 ${x+128},30 ${x+142},75 ${x+128},120 ${x},120 ${x+14},75" fill="${col[i]}" fill-opacity=".2" stroke="${col[i]}" stroke-width="1.5"/>`+T(x+72,68,`${i+1} ${n[0]}`,{fw:900,fs:13.5,c:i===3?'#b06000':col[i]})+T(x+72,92,n[1],{fs:11,c:C.m,fw:500});});
 s+=R(10,145,700,44,C.bg)+T(360,172,'口诀：所有情绪都可以接纳，不是所有行为都可以接受　→　先冷静，再连接，后讲道理',{fs:13,fw:700,c:C.b});
 return S(200,s);})();
// 8 工具阶梯
F.ladder=(()=>{const L=[['预防','调整环境、预告、别饿着累着'],['有计划的忽略','不危险的求关注行为'],['转移和替代','"积木不能扔，球可以"'],['自然结果','不救场，事后聊'],['逻辑后果','相关、尊重、合理、事先告知'],['冷静时间','约每岁 1 分钟'],['收回特权','6 岁以上，事先约定']];
 let s='';L.forEach((x,i)=>{const y=290-i*40,X=40+i*80;s+=R(X,y,300,32,i<2?C.l:i<5?C.b:C.p,{op:.18,rx:7})+T(X+12,y+21,`${i+1} ${x[0]}`,{a:'start',fw:800})+T(X+150,y+21,x[1],{a:'start',fs:11.5,c:C.m,fw:500});});
 return S(330,s+A(30,320,30,40)+T(42,30,'越往上越"重"，先用下面的',{a:'start',c:C.m,fs:12})+T(700,320,'体罚、吼骂、羞辱不在梯子上',{a:'end',c:C.r,fw:800,fs:12.5}));})();
// 9 青春期时间差
F.teen=(()=>{const X=a=>70+(a-10)*40,Y=v=>260-v*2;let p1='',p2='';for(let a=10;a<=25;a+=.5){const v1=30+60*Math.exp(-Math.pow(a-15.5,2)/10),v2=20+80/(1+Math.exp(-(a-17.5)/2));p1+=`${X(a)},${Y(v1)} `;p2+=`${X(a)},${Y(v2)} `;}
 let s=`<rect x="${X(13)}" y="20" width="${X(17.5)-X(13)}" height="240" fill="${C.r}" fill-opacity=".08"/>`+T((X(13)+X(17.5))/2,40,'冒险高发区',{c:C.r,fw:800});
 s+=`<polyline points="${p1}" fill="none" stroke="${C.c}" stroke-width="3.5"/><polyline points="${p2}" fill="none" stroke="${C.b}" stroke-width="3.5"/>`;
 s+=`<line x1="70" y1="260" x2="680" y2="260" stroke="${C.g}"/>`;for(let a=10;a<=25;a+=5)s+=T(X(a),282,a+' 岁',{c:C.m,fs:12});
 s+=T(X(15.5),Y(92)-6,'奖赏系统（油门）：寻求刺激、在意同伴',{c:'#D9603A',fw:800,fs:12.5})+T(X(23),Y(93)-10,'控制系统（刹车）',{c:C.b,fw:800,fs:12.5});
 return S(300,s);})();
// 10 场景通用顺序
F.flow=(()=>{const N=[['安全','移开危险，必要时抱离'],['大人先冷静','深呼吸，降低声音'],['连接','接住情绪，命名'],['引导','规则、办法、后果'],['修复复盘','抱一抱，事后再聊']],col=[C.r,C.y,C.b,C.p,C.l];
 let s='';N.forEach((n,i)=>{const x=12+i*142;s+=R(x,30,124,86,'#fff',{s:col[i],sw:2})+`<circle cx="${x+20}" cy="52" r="12" fill="${col[i]}"/>`+T(x+20,57,i+1,{c:'#fff',fw:900,fs:12})+T(x+70,57,n[0],{fw:900,fs:13.5})+T(x+62,92,n[1],{fs:11,c:C.m,fw:500});if(i<4)s+=A(x+126,73,x+140,73);});
 return S(140,s);})();
// 11 读书路线
F.road=(()=>{const N=[['0–1 岁','卫健委照护指南','父母的语言'],['1–3 岁','培养高情商的孩子','全脑教养法'],['3–6 岁','如何说孩子才会听','3–6 岁学习与发展指南'],['6–12 岁','自驱型成长','如何说孩子才会听'],['12–18 岁','青少年的情绪世界','自驱型成长']],col=[C.b,C.l,C.y,C.p,C.c];
 let s=`<line x1="40" y1="60" x2="690" y2="60" stroke="url(#gb)" stroke-width="5" stroke-linecap="round"/>`;N.forEach((n,i)=>{const x=80+i*140;s+=`<circle cx="${x}" cy="60" r="11" fill="#fff" stroke="${col[i]}" stroke-width="4"/>`+T(x,35,n[0],{fw:900})+R(x-64,88,128,30,col[i],{op:.16,rx:8})+T(x,108,'📖 '+n[1],{fs:11.5})+R(x-64,124,128,30,col[i],{op:.16,rx:8})+T(x,144,'📖 '+n[2],{fs:11.5});});
 return S(170,s);})();

// 12 阶段一张图
const STG=[['0–1 岁','建立信任','照顾者','95 : 5',['读懂信号、及时回应','安全睡眠 + 回应式喂养','你来我往：每天多次对话','趴着玩、户外、不看屏幕'],'卫健委照护指南 · 父母的语言'],
['1–3 岁','自主萌芽','守护者','85 : 15',['保护"我自己来"','语言爆发期：扩展与共读','发脾气时做"外接大脑"','3–5 条规则 + 转移替代'],'培养高情商的孩子 · 全脑教养法'],
['3–6 岁','在游戏里学规则','引导者','70 : 30',['角色扮演和规则游戏','一起定规则 + 逻辑后果','情绪词汇 + 冲突四步','学习品质，不提前学课本'],'如何说孩子才会听 · 3–6 岁指南'],
['6–12 岁','能力与习惯','教练','50 : 50',['作业分五步移交','找到一件"我做得不错"的事','时间、屏幕、零花钱自我管理','合作解决问题'],'自驱型成长 · 如何说孩子才会听'],
['12–18 岁','放手与身份','顾问','25 : 75',['关系第一：让他愿意说','底线 / 可谈判 / 他决定','关注情绪与睡眠','每年交出几件事'],'青少年的情绪世界 · 自驱型成长']];
STG.forEach((s,k)=>{let b=R(10,10,700,70,C.b,{op:.1,rx:14})+T(34,44,s[0],{a:'start',fw:900,fs:22,c:C.b})+T(34,66,s[1],{a:'start',c:C.m,fs:13})+T(686,40,'父母角色：'+s[2],{a:'end',fw:800})+T(686,64,'父母 : 孩子 = '+s[3],{a:'end',c:C.m,fs:12.5});
 const col=[C.b,C.l,C.p,C.c];s[4].forEach((x,i)=>{const X=10+i*176;b+=R(X,96,166,86,'#fff',{s:col[i],sw:2})+`<circle cx="${X+22}" cy="120" r="12" fill="${col[i]}"/>`+T(X+22,125,i+1,{c:'#fff',fw:900,fs:12})+T(X+83,160,x,{fs:12,fw:700});});
 b+=R(10,196,700,36,C.bg,{rx:10})+T(360,219,'📖 本阶段必读：'+s[5],{fs:12.5,fw:700,c:C.b});F['stage'+k]=S(244,b);});
window.FIGS=F;
})();
