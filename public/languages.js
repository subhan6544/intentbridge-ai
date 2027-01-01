// Only generated instructions are localized. User-supplied text stays verbatim.
export const languages = {en:'English',es:'Español',ur:'اردو'};
const languageHints = [
  ['game',/گیم|کھیل|ریسنگ|\b(?:video)?juegos?\b|\bcarreras\b/ui],
  ['software',/ویب سائٹ|ایپ|سافٹ ویئر|aplicación|sitio web|programación/ui],
  ['creative',/ای میل|مضمون|کہانی|correo|ensayo|cuento/ui],
  ['research',/تحقیق|موازنہ|investiga|compara|fuentes/ui],
  ['data',/اعداد|ڈیٹا|datos|hoja de cálculo/ui],
  ['design',/تصویر|ڈیزائن|diseño|foto|imagen/ui],
  ['learning',/سکھا|سمجھا|enseña|aprend|explica/ui]
];
export function languageHint(text) {
  return languageHints.find(([,re])=>re.test(text))?.[0];
}

const actionsByFocus = {
  physics:['Comprueba gravedad, fricción y colisiones a dos tasas de fotogramas.','دو مختلف فریم ریٹس پر کششِ ثقل، رگڑ اور ٹکراؤ کو جانچیں۔'],
  driving:['Ajusta la adherencia y el frenado. Compara distancias de frenado en seco y en mojado a la misma velocidad y a dos tasas de FPS.','ٹائروں کی گرفت اور بریک کو بہتر بنائیں۔ ایک ہی رفتار سے خشک اور گیلی سڑک پر دو مختلف فریم ریٹس کے ساتھ رکنے کا فاصلہ ناپیں۔'],
  visuals:['Compara sombras y texturas desde la misma cámara con dos iluminaciones.','ایک ہی زاویے سے دو روشنیوں میں سائے اور سطحوں کا موازنہ کریں۔'],
  behavior:['Comprueba las reacciones de los personajes con y sin línea de visión.','کرداروں کا ردعمل اس وقت جانچیں جب وہ ہدف دیکھ سکیں اور جب ہدف اوجھل ہو۔'],
  sound:['Compara el sonido a distancia y detrás de un obstáculo.','قریب، دور اور رکاوٹ کے پیچھے آواز کا موازنہ کریں۔'],
  features:['Muestra el flujo normal y cómo recuperarse de un error.','معمول کے استعمال اور خرابی کے بعد بحالی کا طریقہ دکھائیں۔'],
  debug:['Reproduce el fallo y añade una prueba de regresión.','خرابی دوبارہ پیدا کریں اور اس کی واپسی روکنے کے لیے ٹیسٹ لکھیں۔'],
  performance:['Compara tiempos antes y después bajo la misma carga.','ایک ہی بوجھ پر تبدیلی سے پہلے اور بعد کا وقت ناپیں۔'],
  ux:['Prueba el flujo con teclado y en una pantalla pequeña.','کی بورڈ اور چھوٹی اسکرین پر کام مکمل کر کے دیکھیں۔'],
  clear:['Presenta primero la idea principal con palabras sencillas.','مرکزی بات پہلے اور آسان الفاظ میں بیان کریں۔'],
  warm:['Usa detalles concretos y un tono amable.','واضح تفصیل اور دوستانہ لہجہ استعمال کریں۔'],
  formal:['Mantén un tono profesional y verifica nombres y fechas.','پیشہ ورانہ لہجہ رکھیں اور نام اور تاریخیں جانچیں۔'],
  persuade:['Relaciona un beneficio concreto con el siguiente paso.','ایک واضح فائدہ اور اگلا قدم بتائیں۔'],
  sources:['Vincula cada afirmación a una fuente primaria con fecha.','ہر دعوے کے ساتھ تاریخ اور اصل ماخذ کا حوالہ دیں۔'],
  comparison:['Compara con las mismas unidades, región y periodo.','ایک ہی خطے، مدت اور اکائیوں کے مطابق موازنہ کریں۔'],
  limits:['Distingue los datos de las inferencias y explica la incertidumbre.','حقائق اور اندازوں میں فرق واضح کریں اور غیر یقینی پہلو بتائیں۔'],
  quality:['Comprueba tipos, duplicados y valores ausentes. Indica cuántas filas quedan.','اقسام، دہرائے گئے اندراجات اور خالی قدریں جانچیں اور باقی قطاریں گنیں۔'],
  trends:['Define la métrica y compara periodos equivalentes con cálculos reproducibles.','پیمانہ واضح کریں اور یکساں مدتوں کا موازنہ حساب کے ساتھ دکھائیں۔'],
  chart:['Indica unidades y comprueba los totales del gráfico.','گراف پر اکائیاں لکھیں اور مجموعوں کی جانچ کریں۔'],
  composition:['Define el punto focal y comprueba el recorte al tamaño final.','مرکزی نقطہ متعین کریں اور حتمی سائز میں تراش جانچیں۔'],
  light:['Compara dos iluminaciones desde el mismo ángulo y comprueba las sombras.','ایک ہی زاویے سے دو مختلف روشنیوں کا موازنہ کریں اور سائے جانچیں۔'],
  palette:['Define una paleta y comprueba el contraste.','رنگ منتخب کریں اور ان کا تضاد جانچیں۔'],
  steps:['Explica un paso a la vez y define los términos nuevos.','ہر مرحلہ الگ سمجھائیں اور نئی اصطلاحات کی وضاحت کریں۔'],
  examples:['Resuelve un ejemplo y cambia un dato para mostrar el efecto.','ایک مثال حل کریں اور ایک قدر بدل کر نتیجہ دکھائیں۔'],
  practice:['Propón un ejercicio con pista y solución separada.','مشق کے ساتھ اشارہ دیں اور حل الگ لکھیں۔'],
  plan:['Ordena las tareas por dependencias, personas y tiempo disponible.','دستیاب افراد، وقت اور ضروری مراحل کے مطابق کام ترتیب دیں۔'],
  draft:['Entrega una primera versión e indica qué falta.','ابتدائی مسودہ فراہم کریں اور بتائیں کیا باقی ہے۔'],
  advice:['Compara las opciones con los mismos criterios y explica sus costes.','ایک ہی معیار سے متبادل حل اور ان کی لاگت کا موازنہ کریں۔'],
  feedback:['Prioriza los problemas y da un ejemplo antes y después del cambio.','اہم مسائل پہلے لکھیں اور تبدیلی سے پہلے اور بعد کی مثال دکھائیں۔']
};

export function localizedSections(spec, driving) {
  const {language,answers,focus,domain,length,target}=spec;
  const ur=language==='ur';
  const choose=(es,urdu)=>ur?urdu:es;
  const sections=[];
  const add=(tag,heading,text)=>{if(text)sections.push({tag,heading,text});};
  add('task',choose('Tarea','کام'),spec.request);
  const labels=ur ? ['مقصد','پس منظر','شرائط','کامیابی کا معیار','حقیقت پسندی'] :
    ['Objetivo','Contexto','Restricciones','Criterios de aceptación','Realismo'];
  const details=['goal','context','constraints','success','realism'].map((key,i)=>
    answers[key] ? labels[i]+': '+answers[key] : '').filter(Boolean);
  add('requirements',choose('Requisitos','ضروریات'),details.join('\n'));
  if (!focus.length && !answers.realism) {
    add('clarify_first',choose('Aclara primero','پہلے وضاحت لیں'),domain==='game' ?
      choose('Pregunta si se busca mejorar la física, los gráficos, el comportamiento o el sonido antes de hacer cambios.',
        'تبدیلی سے پہلے پوچھیں کہ بہتری حرکت، مناظر، کرداروں یا آواز میں درکار ہے۔') :
      choose('Si el objetivo es ambiguo, pregunta qué resultado se espera antes de suponerlo.',
        'اگر مقصد واضح نہ ہو تو اندازہ لگانے سے پہلے مطلوبہ نتیجہ پوچھیں۔'));
  }
  const steps=focus.map(id=>actionsByFocus[driving && id==='physics'?'driving':id][ur?1:0]);
  add('approach',choose('Método','طریقہ'),steps.map(s=>'- '+s).join('\n'));
  const instructions=[choose('Responde en español. Respeta todas las condiciones indicadas.','جواب اردو میں دیں۔ تمام شرائط کا خیال رکھیں۔')];
  if(length!=='Concise') instructions.push(choose('Señala qué comprobaste y qué sigue sin verificar.','بتائیں کہ کیا جانچا اور کس چیز کی تصدیق باقی ہے۔'));
  if(length==='Detailed') instructions.push(choose('Explica tus decisiones y comprueba cada requisito por separado.','اپنے فیصلوں کی وجہ بتائیں اور ہر شرط الگ جانچیں۔'));
  if(target==='Coding agent') instructions.push(choose('Inspecciona el proyecto, realiza el cambio y comunica los archivos y pruebas reales.','منصوبہ دیکھ کر تبدیلی کریں اور متاثرہ فائلوں اور حقیقی ٹیسٹوں کی اطلاع دیں۔'));
  add('delivery',choose('Entrega','جواب'),instructions.join(' '));
  return sections;
}
