import {writeFileSync,readFileSync} from 'node:fs'
async function fetchText(url) {
  const response = await fetch(url)
  if (!response.ok) throw Error(response.status+' '+url)
  return response.text()
}
const page = process.argv[2] ? readFileSync(process.argv[2],'utf8') :
  await fetchText('https://github.com/users/Jamesss09/contributions')
const repos = JSON.parse(process.argv[3] ? readFileSync(process.argv[3],'utf8').replace(/^\uFEFF/,'') :
  await fetchText('https://api.github.com/users/Jamesss09/repos?per_page=100'))
const calendar = new Map()
for (const [tag] of page.matchAll(/<td\b[^>]*>/gi)) {
  const date = tag.match(/data-date="([0-9-]+)"/)?.[1]
  const level = tag.match(/data-level="([0-4])"/)?.[1]
  if(date && level) calendar.set(date, Number(level))
}
const dates = [...calendar.keys()].sort()
if (dates.length < 360 || !repos.length) throw Error('Incomplete GitHub response')
const colors = ['#452032','#7e203a','#b72c48','#ec576b','#ffad9c']
let grid = '', path = '', days = 0
const start = new Date(dates[0]).getUTCDay()
const weeks = Math.ceil((dates.length+start)/7)
const left = (960-weeks*17)/2
dates.forEach((date,i)=>{
  const level = calendar.get(date)
  const week = Math.floor((i+start)/7)
  const x = left+week*17, y = 96+(i+start)%7*17
  grid += '<rect x="'+x+'" y="'+y+'" width="14" height="14" rx="3" fill="'+colors[level]+'"/>\n'
  if (level) days++
})
for(let w=0;w<weeks;w++){
  const x=left+w*17+7
  const row = Math.round(3+2*Math.sin(w*.43))
  path += (w?'H':'M')+x+(w?'V':' ')+(103+row*17)
}
const languages = new Map()
for(const {language,fork} of repos) if(language && !fork) languages.set(language,(languages.get(language)||0)+1)
const top = [...languages].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([name])=>name.replaceAll('&','&amp;').replaceAll('<','&lt;')).join(' · ')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="258" viewBox="0 0 960 258">
<title>GitHub activity through ${dates.at(-1)}. ${days} active days.</title>
<style>text{font-family:Arial,sans-serif;fill:#fff5e8;font-size:24px}.label{font-size:15px;letter-spacing:2px;fill:#ffcf8f}@media(prefers-reduced-motion:reduce){.snake{display:none}}</style>
<rect width="960" height="258" rx="16" fill="#270b16"/>
<text class="label" x="32" y="35">ACTIVE DAYS</text><text x="32" y="69">${days}</text>
<text class="label" x="210" y="35">PUBLIC REPOS</text><text x="210" y="69">${repos.length}</text>
<text class="label" x="410" y="35">TOP LANGUAGES BY REPOSITORY</text><text x="410" y="69">${top}</text>
${grid}
<g class="snake">${Array.from({length:7},(_,i)=>`<circle r="${4+i*.52}" fill="${i===6?'#fff4c2':'#e6ac45'}"><animateMotion path="${path}" begin="-${i*.14}s" dur="16s" repeatCount="indefinite"/></circle>`).join('')}</g>
<text class="label" x="32" y="240">${dates[0]}  /  ${dates.at(-1)}</text>
</svg>`
writeFileSync('assets/activity.svg',svg+'\n')
console.log(days,dates.at(-1),top)
