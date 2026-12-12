const houses=[
['Gryffindor','Courage & daring','#ffb69d','#531b27','game games hackathon challenge experiment prototype adventure experimental creative demo'],
['Ravenclaw','Wit & wisdom','#a5d7ff','#12345a','data analysis research learning learn tutorial sql python study algorithms analytics ai course'],
['Hufflepuff','Loyalty & patience','#ffdc88','#523b14','docs community guide accessibility testing test tests qa support documentation help template resources'],
['Slytherin','Ambition & cunning','#97dfbb','#103e36','automation cloud deploy devops workflow api bot productivity tools cli backend optimization scheduler']
]
const $=id=>document.getElementById(id)
function show(t,p){
 const crest=$('detail-crest')
 crest.hidden=!houses.some(h=>h[0]===t)
 if(!crest.hidden)crest.src=t.toLowerCase()+'.svg'
 $('title').textContent=t;$('bodyText').textContent=p;$('modal').showModal()}
function info(){show('How the Hat decides','Enter a GitHub username to sort up to 100 recently updated public repositories, including forks. Each matching keyword in the name, description, topics or main language earns one point for its house. Select any house before sorting to see its keywords.\n\nA tie or an empty score is settled by a repeatable calculation using the repository name. This is a playful reading of project metadata, never a rating of your work.')}
function about(){show('About Spellbound','An independent Harry Potter fan project by Mayumi Shehara. Unaffiliated with GitHub or the Harry Potter rights holders.\n\nYour browser sends the username directly to GitHub’s REST API. No sign-in, private code or tokens are used. Results stay in this tab until you reload.\n\nSupport · mayumishehara2601@gmail.com')}
function sortRepo(r){
 const words=new Set([r.name,r.description,r.language,...(r.topics||[])].join(' ').toLowerCase().split(/[^a-z0-9]+/))
 const hits=houses.map(h=>h[4].split(' ').filter(w=>words.has(w)))
 const best=Math.max(...hits.map(a=>a.length)), choices=hits.map((a,i)=>i).filter(i=>hits[i].length===best)
 const pick=choices[[...r.name].reduce((v,c)=>(v*31+c.charCodeAt(0))>>>0,0)%choices.length]
 return {...r,pick,why:best?'Clues found · '+hits[pick].join(', ')+(choices.length>1?' · The repository name broke a tie.':''):'No keyword clues. The Hat used the repository name as a lucky draw.'}
}
let repos=[],profile='',filter=-1,request
function render(){
 $('heading').textContent=profile||'The Four Houses'
 $('cards').replaceChildren()
 houses.forEach(([name,trait,c,bg,keys],i)=>{
 const btn=document.createElement('button')
 btn.style.cssText='--c:'+c+';--bg:'+bg
 btn.className=filter===i?'on':''
 const count=repos.filter(r=>r.pick===i).length
 btn.innerHTML='<img class="crest" alt="" src="'+name.toLowerCase()+'.svg"><div><b>'+name+'</b><small>'+(profile?count+' '+(count===1?'repository':'repositories'):trait)+'</small></div>'
 btn.onclick=()=>{if(!profile)return show(name,trait+'\n\nThe Hat looks for these words in project metadata.\n\n'+keys.split(' ').join(', '));filter=filter===i?-1:i;render();$('cards').children[i].focus({preventScroll:true})}
 $('cards').append(btn)
 })
 const list=$('results');list.replaceChildren()
 if(!profile)return
 const items=repos.filter(r=>filter<0||r.pick===filter)
 function add(parent,tag,label){const el=document.createElement(tag);el.textContent=label;parent.append(el);return el}
 const row=add(list,'div','');row.className='row'
 add(row,'h3',filter<0?'All repositories ('+items.length+')':houses[filter][0]+' ('+items.length+')')
 if(filter>=0)add(row,'button','Show all').onclick=()=>{filter=-1;render()}
 add(row,'button','Sort another profile').onclick=()=>{$('user').focus();window.scrollTo(0,0)}
 if(!items.length)add(list,'p','The Hat sent no repositories to this house.')
 for(const r of items){
 const article=add(list,'article','');article.style.setProperty('--c',houses[r.pick][2])
 const badge=add(article,'b',houses[r.pick][0])
 const crest=document.createElement('img')
 crest.alt=''
 crest.src=houses[r.pick][0].toLowerCase()+'.svg'
 badge.prepend(crest)
 const title=add(article,'h3','')
 if(r.full_name){const link=add(title,'a',r.name);link.href='https://github.com/'+r.full_name.split('/').map(encodeURIComponent).join('/');link.target='_blank';link.rel='noopener noreferrer'}
 else title.textContent=r.name
 if(r.description)add(article,'p',r.description)
 add(article,'small',r.why)
 }
}
function finish(data,label){
 repos=data.map(sortRepo);filter=-1;profile=label;$('msg').textContent='';render();$('hall').scrollIntoView()
}
$('demo').onclick=()=>{request?.abort();finish([
 ['quidditch-challenge','A broomstick racing game for the House Cup.'],
 ['potions-lab','Study potion ingredients with SQL and data analysis.'],
 ['house-elf-help','A community guide to accessible common rooms.'],
 ['owl-post','A delivery bot for workflow automation.'],
 ['marauders-map','An experimental prototype of a moving castle map.'],
 ['spellbook','A Python tutorial for first-year witches and wizards.']
].map(([name,description])=>({name,description})),'Sample · Hogwarts')}
$('lookup').onsubmit=async e=>{
 e.preventDefault();request?.abort();const ctrl=request=new AbortController()
 const name=$('user').value.trim().replace(/^@/,'')
 const msg=$('msg')
 if(!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(name)){msg.textContent='Enter a GitHub username, such as mayucodes.';return}
 repos=[];profile='';filter=-1;render()
 msg.textContent='The Hat is reading your repositories…'
 const timer=setTimeout(()=>ctrl.abort(),15000)
 try{
 const res=await fetch('https://api.github.com/users/'+name+'/repos?type=owner&sort=updated&per_page=100',{signal:ctrl.signal,credentials:'omit'})
 if(ctrl!==request||ctrl.signal.aborted)return
 if(!res.ok){msg.textContent=res.status===404?'Profile not found. Check the spelling.':[403,429].includes(res.status)?'GitHub limited requests. Try again later or use the sample.':'GitHub is unavailable. Please try again.';return}
 const data=await res.json()
 if(ctrl!==request||ctrl.signal.aborted)return
 if(!data.length){msg.textContent='No public repositories found. Try another username or the sample.';return}
 finish(data,'@'+name+' · '+(data.length===100?'Latest 100':'Sorting results'))
 }catch{if(request===ctrl&&(!ctrl.signal.aborted||!profile))msg.textContent='Couldn’t reach GitHub. Retry or try the sample profile.'}
 finally{clearTimeout(timer)}
}
render()
