(function(){
'use strict';

const {config}=window.SBModel;
const local=(ru,kz,en)=>window.SBI18n.text(ru,kz,en);
const escape=value=>window.SBUI.h(value??'—');
const table=(headers,rows,footer)=>`<table class="example-table"><thead><tr>${headers.map(label=>`<th scope="col">${escape(label)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>${footer?`<tfoot><tr><th scope="row">${escape(footer[0])}</th><td>${escape(footer[1])}</td></tr></tfoot>`:''}</table>`;
const list=items=>`<ul>${items.map(item=>`<li>${escape(item)}</li>`).join('')}</ul>`;

function excel({rawDates,rawAmounts,uniqueRows,days}){
 const money=window.SBUI.money;
 const headers=[local('Дата','Күні','Date'),local('Сумма','Сома','Amount')];
 const clean=uniqueRows.map((index,row)=>[escape(new Intl.DateTimeFormat(window.SBI18n.locale(),{dateStyle:'short',timeZone:'UTC'}).format(Date.UTC(config.exampleDate.year,config.exampleDate.month-1,days[row]))),money(rawAmounts[index])]);
 const total=uniqueRows.reduce((sum,index)=>sum+rawAmounts[index],0);
 return [table(headers,rawDates.map((date,index)=>[escape(date||'—'),Number.isFinite(rawAmounts[index])?money(rawAmounts[index]):'—'])),
  table(headers,clean,[local('Итого','Жиыны','Total'),money(total)])];
}

function information(){
 const names=['DEMO Atlas','DEMO Orbit'];
 const headers=[local('Название','Атауы','Name'),local('Тип','Түрі','Type'),local('Формат','Өткізу түрі','Format'),local('Статус','Мәртебесі','Status'),local('Источник','Дереккөз','Source')];
 const rows=[
  [names[0],local('Кружок','Үйірме','Club'),local('Онлайн','Онлайн','Online'),local('Открыт','Ашық','Open')],
  [names[1],local('Курс','Курс','Course'),local('Очно','Офлайн','In person'),local('По записи','Алдын ала жазылу қажет','By appointment')]
 ];
 return [list([names[0]+'?',names[1],names[0]]),table(headers,rows.map((row,index)=>[...row.map(escape),`<a href="https://example.com/${index?'orbit':'atlas'}" target="_blank" rel="noopener noreferrer">${escape(local('Ссылка DEMO','DEMO сілтемесі','DEMO link'))}</a>`]))];
}

function content(){
 const brief=local('Нужен короткий пост об открытии вымышленного клуба наблюдателей. Тон дружелюбный.','Ойдан шығарылған бақылаушылар клубының ашылуы туралы қысқа, жылы мәнерде жазылған жарияланым керек.','Write a short, friendly post announcing a fictional stargazing club.');
 const title=local('Смотрим на звёзды вместе','Жұлдыздарды бірге тамашалайық','Look up together');
 const copy=local('Клуб DEMO Orbit приглашает на вечер наблюдений. Захватите блокнот и свои вопросы.','DEMO Orbit клубы жұлдыздарды тамашалау кешіне шақырады. Қойындәптеріңізді алып, сұрақтарыңызды дайындап келіңіз.','DEMO Orbit invites you to an evening of stargazing. Bring a notebook and your questions.');
 return [`<p>${escape(brief)}</p>`,`<div class="example-post"><h5>${escape(title)}</h5><p>${escape(copy)}</p><p>#DemoOrbit</p></div>`];
}

function prices({rows}){
 const shops=['DEMO A','DEMO B','DEMO C'];
 const products=[
  local('Блокнот','Қойындәптер','Notebook'),local('Ручка','Қалам','Pen'),local('Папка','Құжатқап','Folder'),
  local('Линейка','Сызғыш','Ruler'),local('Конверт','Хатқалта','Envelope')
 ];
 return [list(shops),table([local('Товар','Тауар','Product'),...shops],rows.map((values,index)=>[escape(products[index]),...values.map(window.SBUI.money)]))];
}

function catalog({capacity}){
 const title=local('Бутылка DEMO Orbit','DEMO Orbit құтысы','DEMO Orbit bottle');
 const values=[
  [local('Цвет','Түсі','Colour'),local('Зелёный','Жасыл','Green')],
  [local('Объём','Сыйымдылығы','Capacity'),capacity+' '+local('мл','мл','ml')],
  [local('Материал','Материалы','Material'),local('Сталь','Болат','Steel')],
  [local('Крышка','Қақпағы','Lid'),local('Винтовая','Бұрандалы','Screw top')]
 ];
 const description=local('Многоразовая бутылка для воды со стальным корпусом и винтовой крышкой.','Болаттан жасалған, бұрандалы қақпағы бар көп рет қолданылатын су құтысы.','A reusable water bottle with a steel body and screw-top lid.');
 return [`<p>${escape(['DEMO Orbit',...values.map(([,value])=>value)].join(' / '))}</p>`,
  `<h5>${escape(title)}</h5><dl class="example-attributes">${values.map(([key,value])=>`<div><dt>${escape(key)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl><p>${escape(description)}</p>`];
}

function render(service){
 const demo=config.examples[service.id];
 const tier=service.levels[demo.level];
 const [before,after]={excel,information,content,prices,catalog}[service.id](demo);
 const label=local('DEMO · иллюстративный пример на вымышленных данных','DEMO · ойдан шығарылған деректерге негізделген үлгі','DEMO · illustrative example using fictional data');
 const {loc,money,timing}=window.SBUI;
 return `<section class="surface work-example" data-example="${escape(service.id)}"><h2 class="ck-ex-title">${local('Пример результата','Нәтиже мысалы','Example result')}</h2><p class="tag demo">${escape(label)}</p><p class="ck-small">${local(`Размер ${demo.level}`,`${demo.level} өлшемі`,`Size ${demo.level}`)} · ${window.SBUI.rangeLabel(demo.level)}</p><div class="example-comparison"><section><h4>${local('Было','Бұрын','Before')}</h4>${before}</section><section><h4>${local('Стало','Кейін','After')}</h4>${after}</section></div><details><summary>${local('Критерии приёмки','Қабылдау талаптары','Acceptance checklist')}</summary>${list(loc(tier.criteria))}</details></section>`;
}
window.SBExamples={render};
})();
