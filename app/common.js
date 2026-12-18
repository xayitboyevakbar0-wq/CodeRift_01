export const ranks=['Intern I','Intern II','Junior I','Junior II','Middle I','Middle II','Senior I','Senior II','Tech Lead','Staff Engineer','Principal Engineer','CTO']
export const prizes=[100,120,140,160,180,200,220,240,260,280,300,400]
export const alias=['Neon','Zero','Luna','Orbit','Pixel','Delta','Atlas','Byte','Orion','Nova','Cyber','Turbo','Echo','Sky']
export const format=i=>String(i).padStart(2,'0')
export const beasts=['Temir ajdar','Tungi ajdar','Bo‘ron ajdari']
export const tech=i=>i<5?'HTML':i<8?'CSS':'JavaScript'
export const lessons=[
['Birinchi HTML kodingiz','HTML brauzerga sahifa tuzilishini bildiradi. Burchakli qavslar ichidagi belgi teg deyiladi. h1 asosiy sarlavha, p esa xatboshi yaratadi. Matnni ochuvchi va yopuvchi teg orasiga yozing. Yopuvchi tegda / bor.',['<h1>Himoya</h1>','<p>Qalqon</p>']],
['Ichma-ich elementlar','Bo‘limni section, umumiy konteynerni div bilan belgilang. Ichki element birinchi yopiladi. h2 ikkinchi darajali sarlavha, p esa xatboshi.',['<div><p>Muz</p></div>','<section><h2>Sehr</h2></section>']],
['Tugma va havola','button tugma hosil qiladi. a havola yaratadi. href qayerga o‘tishni bildiradi. # belgisi shu sahifadagi id ni ko‘rsatadi.',['<button>Hujum</button>','<a href="#uy">Qaytish</a>']],
['Atributlar','class bir nechta elementni guruhlaydi. id sahifadagi yagona elementni belgilaydi. Atributni ochuvchi teg ichida yozing.',['<div class="ice">Muz</div>','<p id="hp">Kuch</p>']],
['Ro‘yxat','ul belgili, ol raqamlangan ro‘yxat yaratadi. Har bir bandni alohida li bilan o‘rang. Elementlar tartibini saqlang.',['<ul><li>Muz</li><li>Nur</li></ul>','<ol><li>Yer</li><li>Suv</li></ol>']],
['Ranglar','CSS sahifa ko‘rinishini boshqaradi. Avval qaysi element o‘zgarishini yozing. So‘ng figurali qavs ichida xossa va uning qiymatini ikki nuqta bilan ajrating. Nuqta klassni tanlaydi. color matn rangini, background fonni o‘zgartiradi.',['.ice { color: blue; }','.wall { background: red; }']],
['O‘lcham va bo‘shliq','ID selektori # bilan boshlanadi. width kenglik, padding ichki bo‘shliq, margin esa tashqi bo‘shliq. px piksel birligi.',['#shield { width: 90px; }','#orb { padding: 8px; }','#fire { margin: 4px; }']],
['Moslashuvchan joylashuv','Avval display: flex yozing. justify-content asosiy o‘qda, align-items esa ko‘ndalang o‘qda joylashtiradi. center markazni bildiradi.',['.team { display: flex; justify-content: center; }','.team { display: flex; align-items: center; }']],
['O‘zgaruvchilar','JavaScript sahifaga harakat qo‘shadi. O‘zgaruvchi qiymatni nom bilan saqlaydi. = orqali qiymat beriladi. let o‘zgarishi mumkin bo‘lgan qiymatni, const qayta tayinlanmaydigan qiymatni e’lon qiladi. Son qo‘shtirnoqsiz, matn qo‘shtirnoqda yoziladi.',['let hp = 90;','const skill = "Muz";']],
['Shartli himoya','if «agar» degani. if dan so‘ng shartni qavs ichida yozing. < kichik, > katta, >= katta yoki teng degani. Shart rost bo‘lsa, figurali qavsdagi buyruq ishlaydi. heal() kabi yozuv funksiyani chaqiradi.',['if (hp < 50) { heal(); }','if (mana >= 20) { block(); }']],
['Funksiyalar','Funksiya qayta ishlatish mumkin bo‘lgan buyruqlar guruhidir. function dan keyin nomni va qavsda kiruvchi qiymat nomini yozing. return natijani qaytaradi. * ko‘paytirish, + qo‘shish, - ayirishni bildiradi.',['function hit(x) { return x * 2; }','function heal(x) { return x + 5; }']],
['Yakuniy sinov','for siklida boshlang‘ich qiymat, davom etish sharti va qadam beriladi. i noldan boshlansa, i < 3 sharti bilan amal 3 marta bajariladi. Jang oxirida HTML, CSS va JavaScript bilimlaringizni birlashtiring.',['for (let i = 0; i < 3; i++) { hit(); }','.orb { color: blue; }','<h1>G‘alaba</h1>','function hit(x) { return x * 3; }']]
]
// Only compare tokens in the small teaching language. Player input is never run.
export function matches(i,text,expected){
 const norm=a=>a.trim().replace(/[‘’]/g,"'").replace(/[“”]/g,'"')
 if(i<5){
 const canon=a=>norm(a).replace(/'([^']*)'/g,'"$1"').replace(/\s*=\s*/g,'=').replace(/\s+>/g,'>').replace(/>\s+</g,'><').replace(/>\s+/g,'>').replace(/\s+</g,'<').replace(/<\/?[a-zA-Z0-9]+/g,x=>x.toLowerCase()).replace(/\s+/g,' ')
 return canon(text)===canon(expected)
 }
 if(i<8){
 const canon=a=>norm(a).replace(/\s*([{}:;])\s*/g,'$1').replace(/;}/g,'}')
 return canon(text)===canon(expected)
 }
 const tokens=a=>norm(a).replace(/'([a-zA-Z]+)'/g,'"$1"').replace(/;\s*}/g,'}').replace(/;$/,'').match(/"[^"]*"|[a-zA-Z_$][\w$]*|\d+|>=|\+\+|\S/g)
 return JSON.stringify(tokens(text))===JSON.stringify(tokens(expected))
}
