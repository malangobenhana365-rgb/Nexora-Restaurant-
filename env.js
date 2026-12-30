// Tiny .env loader; existing process environment always takes precedence.
const fs=require('fs'),path=require('path');
function load(){const file=path.join(__dirname,'.env');if(!fs.existsSync(file))return;for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){const m=line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);if(!m||m[1].startsWith('#')||process.env[m[1]]!==undefined)continue;let value=m[2];if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'")))value=value.slice(1,-1);process.env[m[1]]=value;}}
module.exports={load};
