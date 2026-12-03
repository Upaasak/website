import json, urllib.request, urllib.parse, re
src = open('website/cms.js', encoding='utf-8').read()
def q(g):
    u = 'https://7h6avsoz.apicdn.sanity.io/v2025-02-19/data/query/production?query=' + urllib.parse.quote(g)
    return json.load(urllib.request.urlopen(u, timeout=30))['result']
print('PROJECTS'); [print('  ', p) for p in q('*[_type=="project"]|order(order asc){"s":slug.current,title,status,stage,caseFile,"n":count(sections),_updatedAt}')]
print('QUEUE', q('*[_type=="queueItem"]{title,status}'))
print('PUBS'); [print('  ', p) for p in q('*[_type=="publication"]|order(date desc){title,kind,status,date,url,href,link,"pdf":pdf.asset->url}')]
print('POSTS'); [print('  ', p) for p in q('*[_type=="post"]|order(date desc){title,date,kind,tag,sample,pinned}')]
print('PEOPLE'); [print('  ', p) for p in q('*[_type=="person"]|order(order asc){name,alias,links,cv}')]
print('AREAS', q('*[_type=="researchArea"]|order(order asc){code,title}'))
print('drafts visible:', q('count(*[_id in path("drafts.**")])'))
snap = json.load(open('website/content/snapshot.json', encoding='utf-8'))
live = {k: len(q('*[_type=="%s"]._id' % t)) for k, t in [('projects','project'),('posts','post'),('publications','publication'),('people','person')]}
print('snapshot counts', {k: len(snap[k]) for k in live}, 'live', live)
