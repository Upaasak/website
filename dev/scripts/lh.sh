# Usage: sh dev/scripts/lh.sh <out-folder> <page>...   (preview must be running on :5500)
out=dev/lighthouse/$1; shift; mkdir -p "$out"
for p in "$@"; do
  npx -y lighthouse@12.8.2 "http://localhost:5500/$p.html" --quiet --chrome-flags="--headless=new" --output=json --output-path="$out/$p.json" >/dev/null 2>&1
  node -e "const r=require('./$out/$p.json'),c=r.categories,a=r.audits;console.log('$p',Object.values(c).map(x=>x.id+'='+Math.round(x.score*100)).join(' '),'LCP',a['largest-contentful-paint'].displayValue,'FCP',a['first-contentful-paint'].displayValue,'CLS',a['cumulative-layout-shift'].displayValue,'TBT',a['total-blocking-time'].displayValue)"
done
