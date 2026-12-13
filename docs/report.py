"""Сборка отчёта из исходного кода и снимков текущей версии."""
from pathlib import Path
import os, textwrap, re
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
os.chdir(Path(__file__).resolve().parents[1])
d=Document()
sec=d.sections[0]
sec.page_width=Cm(21)
sec.page_height=Cm(29.7)
sec.left_margin=Cm(3)
sec.right_margin=Cm(1.5)
sec.top_margin=sec.bottom_margin=Cm(2)
sec.different_first_page_header_footer=True
for name in ['Normal','Heading 1','Heading 2','Footer']:
 st=d.styles[name]
 st.font.name='Times New Roman'
 st.font.size=Pt(14)
 st.font.color.rgb=RGBColor(0,0,0)
 for k in ['asciiTheme','hAnsiTheme','eastAsiaTheme','cstheme']:
  st.element.rPr.rFonts.attrib.pop(qn('w:'+k),None)
 fmt=st.paragraph_format
 fmt.space_before=fmt.space_after=Pt(0)
 fmt.line_spacing=1.5
 fmt.first_line_indent=Cm(1.25)
 fmt.alignment=3
def prop(p,key,v):
 el=OxmlElement('w:'+key)
 el.set(qn('w:val'),v)
 p._p.get_or_add_pPr().append(el)
def field(p,kind,instr=None):
 r=p.add_run()
 el=OxmlElement('w:fldChar')
 el.set(qn('w:fldCharType'),kind)
 r._r.append(el)
 if instr:
  el=OxmlElement('w:instrText')
  el.set(qn('xml:space'),'preserve')
  el.text=instr
  p.add_run()._r.append(el)
  field(p,'separate')
p=sec.footer.paragraphs[0]
p.alignment=1
p.paragraph_format.first_line_indent=Pt(0)
field(p,'begin',' PAGE ')
field(p,'end')
def para(t='',align=3,bold=False,new=False,after=0):
 p=d.add_paragraph()
 p.alignment=align
 f=p.paragraph_format
 if align!=3:f.first_line_indent=Pt(0)
 f.page_break_before=new
 f.space_after=Pt(after)
 p.add_run(t).bold=bold
 return p
def heading(t,sub=False,new=True):
 p=para(t,0 if sub else 1,True,new,22 if sub else 42)
 p.style='Heading 2' if sub else 'Heading 1'
 p.paragraph_format.keep_with_next=True
 if sub:p.paragraph_format.first_line_indent=Cm(1.25)
 prop(p,'suppressAutoHyphens','1')
 return p
def mono(t,new=False):
 p=para(t,0,new=new)
 p.paragraph_format.line_spacing=Pt(12)
 p.paragraph_format.widow_control=False
 r=p.runs[0]
 r.font.name='Courier New'
 r.font.size=Pt(10)
 return p
def code_lines(file):
 lines=Path(file).read_text(encoding='utf-8-sig').splitlines()
 return [v for l in lines for v in (textwrap.wrap(l,73,replace_whitespace=False,drop_whitespace=False,break_on_hyphens=False) or [''])]
fig=0
def picture(n,title,new=False,w=15,mobile=False):
 global fig
 fig+=1
 images=sorted(Path('docs/screenshots').glob(f'{n:02d}_*.png'))
 p=para('',1,new=new)
 p.paragraph_format.line_spacing=1
 p.paragraph_format.keep_with_next=True
 p.add_run().add_picture(str(images[int(mobile)]),width=Cm(w))
 cap=para(f'Сурет {fig} – {title}',1)
 cap.paragraph_format.keep_together=True
 return cap
para('ҚАЗАҚСТАН РЕСПУБЛИКАСЫНЫҢ ҒЫЛЫМ ЖӘНЕ БІЛІМ МИНИСТРЛІГІ',1,True,after=12)
para('ҚАЗАҚ ҰЛТТЫҚ ҚЫЗДАР ПЕДАГОГИКАЛЫҚ УНИВЕРСИТЕТІ',1,True,after=12)
para('ФИЗИКА, МАТЕМАТИКА ЖӘНЕ ЦИФРЛЫҚ ТЕХНОЛОГИЯЛАР ИНСТИТУТЫ',1,True,after=12)
para('Ақпараттық технологиялар және кітапхана ісі кафедрасы',1,after=55)
para('ЖОБАЛЫҚ ЖҰМЫС',1,True,after=22)
para('Тақырыбы: «Шағын интернет-дүкен MiniShop»',1,True,after=12)
para('Пән: DTAF 303/1 Web әзірлеу негіздері',1)
para('Мамандық: 6B06102 – Ақпараттық жүйелер, 3 курс',1,after=50)
para('Орындаған: [ФИО]',2)
para('Тексерген: Сейдазимов С.Б.',2,after=65)
para('Алматы, 2026',1)
sections=[s.split('|') for s in Path('docs/sections.txt').read_text('utf8').splitlines()]
theory=['Пәндік саланы талдау','Технологияларды таңдау','Жүйеге қойылатын талаптар']
toc=[('КІРІСПЕ',3),('I БӨЛІМ. ТЕОРИЯЛЫҚ БӨЛІМ',4)]+[(f'1.{i+1} '+s,i+4) for i,s in enumerate(theory)]+[('II БӨЛІМ. ПРАКТИКАЛЫҚ БӨЛІМ',7)]+[(f'2.{i+1} '+s[0],7+i) for i,s in enumerate(sections)]+[('ҚОРЫТЫНДЫ',16),('ПАЙДАЛАНЫЛҒАН ӘДЕБИЕТТЕР',17),('ҚОСЫМША',18)]
para('МАЗМҰНЫ',1,True,True,42)
for i,(title,num) in enumerate(toc):
 p=para('',0)
 p.paragraph_format.tab_stops.add_tab_stop(Cm(16.3),WD_TAB_ALIGNMENT.RIGHT,WD_TAB_LEADER.DOTS)
 if not i:field(p,'begin',r' TOC \o "1-2" \h \z \u ')
 p.add_run(title+'\t'+str(num))
 if i==len(toc)-1:field(p,'end')
heading(toc[0][0])
para('Киімді интернет арқылы сатып алғанда адам матаны ұстап көре алмайды. Фотосурет ұнағанымен, қажетті өлшем таусылуы немесе таңдалған аяқкиіммен бірге есептегенде баға жоспарланған сомадан асуы мүмкін. Сондықтан дүкенде баға, өлшем және қор туралы ақпарат шешім қабылдайтын сәтте көрінуі қажет.')
para('Жобаның мақсаты – Қазақстандағы сатып алушыға киім таңдаудан бастап тапсырыстың күйін бақылауға дейінгі әрекеттерді бір интерфейсте орындауға мүмкіндік беретін MiniShop оқу үлгісін жасау.')
para('Зерттеу нысаны – шағын киім дүкеніндегі тауар таңдау мен тапсырысты өңдеу үдерісі. Зерттеу пәні – браузерде тауар нұсқаларын сақтау, іздеу және есептеу тәсілдері.')
para('Жобаның міндеттері')
for s in ['тауардың өлшемін, түсін және қалдығын сипаттау;','каталог пен себетті ортақ дерекке байланыстыру;','бюджетке сәйкес киім жиынтығын таңдау;','әкімші мен сатып алушы әрекеттерін тексеру.']:para('– '+s)
para('Практикалық маңызы – дүкен жұмысын сервер орнатпай көрсету мүмкіндігі. Студент бір тапсырыстың себетке, қоймаға, балдарға және статистикаға қалай әсер ететінін жергілікті ортада тексере алады.')
heading(toc[1][0])
blocks=[
['Киім дүкеніндегі бір атау бірнеше нұсқаны білдіреді. Мысалы, M өлшемді қара жейде мен L өлшемді ақ жейденің атауы бірдей болғанымен, себетте олар бөлек жолдарға жазылады. Осы айырмашылық тапсырысты жинау кезінде маңызды.',
'Маркетплейс үлгісінде сатып алушы көбіне бірнеше сатушының ұсыныстарын баға мен жеткізу шарты бойынша салыстырады. Бір брендтің дүкенінде коллекцияны толық көрсету және үйлесетін бұйымдарды ұсыну маңызды. MiniShop бірінші тәсілден салыстыру кестесін, екіншісінен бір жинаққа бірнеше бұйым қосу мүмкіндігін алды.',
'Каталогқа кірудің екі жолы қарастырылды. Нақты атауды білетін адам іздеу жолын пайдаланады. Ал мақсаты мен бюджеті белгілі адам стилистке сұрау жазады. Екі жағдайда да бір тауар тізімі қолданылады.',
'Қор есебінің қарапайым үлгісінде өлшем негізгі бірлік ретінде алынды. Бір өлшемнің екі түсін таңдағанда олардың жалпы саны қолда бар қордан аспауы керек. Толық өндірістік жүйеде әр түс пен өлшем жұбы үшін жеке қойма коды қажет.'],
['HTML5 құжаттың құрылымын белгілейді. Мысалы, тапсырыс нысанында телефон мен мекенжайдың жеке өрістері бар. Міндетті өрісті бос қалдырған кезде браузер жіберуді тоқтатады. JavaScript қазақстандық нөмірдің пішімін қосымша тексереді.',
'CSS Grid карточкаларды бағандарға бөледі. Flexbox навигацияны, белгішелерді және себеттегі басқару батырмаларын орналастырады. Түс мәндері CSS айнымалыларында сақталғандықтан, қараңғы тақырып қосылғанда барлық бет бірден өзгереді.',
'JavaScript массивтерді сүзуге, бағаны есептеуге және оқиғаларды өңдеуге қолданылады. Скрипттер HTML соңында ретімен жүктеледі. Мұндай құрылым файлды браузерден ашқанда модульдерді желі арқылы алуды қажет етпейді.',
'localStorage жолдық мән сақтайды. Бағдарлама объектіні JSON.stringify арқылы мәтінге, ал қайта ашқанда JSON.parse арқылы объектіге айналдырады. Бұл әдіс оқу үлгісіне ыңғайлы. Оның сыйымдылығы шектеулі және әр браузер профилінің дерегі бөлек.',
'Chart.js дайын массивті диаграммаға айналдырады. Жергілікті көшірме интернет байланысы болмаған кезде де есепті ашуға мүмкіндік береді.'],
['Сатып алушыға қойылатын негізгі талап – тіркелмей каталогты көру, бағаны салыстыру және себет жинау мүмкіндігі. Тіркелген пайдаланушы мекенжайын сақтайды, балдарын жұмсайды және тапсырыстың орындалуын бақылайды.',
'Әкімші жаңа тауар енгізеді, суретті өзгертеді, өлшем қорын түзетеді және тапсырыс күйін жаңартады. Қайтару өтінішінің күйі тапсырыс күйінен бөлек сақталады. Бұл жеткізілген тауарды қайта қарау кезінде бастапқы ақпаратты жоғалтпауға көмектеседі.',
'Есептеу ережесі бойынша жеңілдік екі рет қолданылмайды. Балмен өтелетін бөлік қолдағы балдан да, жеңілдіктен кейінгі сомадан да аспайды. Қойма жеткіліксіз болса, бағдарлама жиынтықтың бір бөлігін ғана қоспайды.',
'Функционалдық емес талаптарға жергілікті іске қосу, екі экран өлшемінде оқу қолайлылығы және бетті қайта жүктегеннен кейін деректің сақталуы кіреді. Кең кесте телефонда өз аймағында көлденең жылжиды.',
'Рөлге байланысты интерфейсті жасыру деректерді толық қорғамайды. Оқу үлгісінде тек ойдан шығарылған деректер пайдаланылады. Нақты дүкенде рұқсатты тексеру, парольдерді қорғау және төлемді растау серверде орындалуы тиіс.']]
for i,arr in enumerate(blocks):
 heading(toc[2+i][0],True,i>0)
 for t in arr:para(t)
heading(toc[5][0])
for i,(title,n,label,intro,detail,file,start) in enumerate(sections):
 heading(f'2.{i+1} '+title,True,i>0)
 para(intro)
 lines=Path(file).read_text(encoding='utf-8-sig').splitlines()
 j=next(j for j,x in enumerate(lines) if start in x)
 first,last=[(0,2),(1,3),(6,9),(0,7),(1,4),(1,7),(1,8),(1,4),(0,9)][i]
 snippet=textwrap.dedent('\n'.join(lines[j+first:j+last]))
 mono(snippet)
 picture(int(n),label,w=13.5 if i==0 else 15)
 para(detail)
heading(toc[-3][0])
para('MiniShop жобасында бір каталог сатып алушының витринасына, стилистке, себетке және басқару беттеріне дерек береді. Баға теңгемен көрсетіледі. Бірдей есептеу функциясын пайдалану себеттегі соманың рәсімдеу кезінде өзгеріп кету қаупін азайтады.')
para('Сынақта сатып алушы тауар таңдап, тіркелді және тапсырыс берді. Әкімші оның күйін өзгертті және қайтару туралы өтінішін қарады. Пайдаланушы кабинетінде осы әрекеттер туралы хабарламалар пайда болды. Жиынтықты бір батырмамен қосу және балды келесі сатып алуда пайдалану да тексерілді.')
para('Нәтижесінде оқу мақсаты орындалды. Жоба деректердің сақталуын, интерфейс оқиғаларын және есептеу ережелерін бір мысалда көрсетеді. Фотосуреттер тауардың шартты көрінісін береді. Өлшем жөніндегі кеңес брендтің нақты кестесін алмастырмайды.')
para('Келесі кезеңде тауар нұсқаларын жеке кодпен белгілеп, қалдықтарды серверде бір транзакциямен өзгерту ұсынылады. Бір уақытта екі сатып алушы соңғы дананы таңдағанда бұл тәсіл артық сатуды болдырмайды. Төлем провайдері қосылған соң балдарды төлем расталған сәтте есептеп, қайтарылған тапсырыстың балдарын түзету қажет.')
heading(toc[-2][0])
for i,s in enumerate(['Бөрібаев Б., Абдрахманова М. Web-технологиялар: HTML және PHP тілдері. 2015.','Создаем динамические веб-сайты с помощью PHP, MySQL, JavaScript, CSS и HTML5. Питер, 2023.','W3Schools. HTML және CSS бойынша оқу материалдары. https://www.w3schools.com/','Современный учебник JavaScript. Массивтер және құжат объектілік моделі. https://learn.javascript.ru/','Playwright. Браузердегі автоматты сынақтар және экран суреттері. https://playwright.dev/docs/screenshots']):
 para(str(i+1)+' '+s,after=14)
heading(toc[-1][0])
extra=[(2,'MiniShop басты беті'),(8,'Таңдаулы тауарлар'),(10,'Киім жиынтығының конструкторы'),(11,'Өлшемді анықтау'),(12,'Әкімшінің шолу беті'),(13,'Тауарларды басқару'),(14,'Тапсырыстар тізімі'),(16,'Пайдаланушыға кіру рұқсатын беру'),(17,'Қолдау қызметінің жауабы'),(19,'Қорды тексеретін бағдарлама үзіндісі'),(20,'Іздеу ұсыныстары'),(21,'Қараңғы тақырып')]
for i,(n,title) in enumerate(extra):picture(n,title,i>0 and i%2==0,14.5 if i<2 else 16)
picture(2,'Телефондағы басты бет',True,9,True)
# Полные листинги, включая разбиение длинных строк только для печати.
for file in ['index.html','js/app.js','js/products.js','js/core.js','js/catalog.js','js/cart.js','js/auth.js','js/style.js','js/admin.js','css/shop.css']:
 lines=code_lines(file)
 from math import ceil
 pages=ceil(len(lines)/53)
 step=ceil(len(lines)/pages)
 for k in range(0,len(lines),step):
  para(file+(' (жалғасы)' if k else ''),0,True,True,8)
  mono('\n'.join(lines[k:k+step]))
out=Path('docs/MiniShop_Жоба.docx')
d.save(out)
check=Document(out)
assert len(check.inline_shapes)==fig
assert [int(p.text.split()[1]) for p in check.paragraphs if p.text.startswith('Сурет ')]==list(range(1,fig+1))
assert all(pic.width<=Cm(16)+1 for pic in check.inline_shapes)
print('Figures',fig,'pages planned',1+sum(bool(p.paragraph_format.page_break_before) for p in check.paragraphs))

