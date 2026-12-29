(() => {
  const $ = id => document.getElementById(id);
  const val = id => ($(id) ? $(id).value : '');
  const setOut = (id, text) => { const el = $(id); if (!el) return; if ('value' in el && el.tagName !== 'DIV') el.value = text; else el.textContent = text; };
  const msg = (text, error=false) => { const el = $('msg'); if (el) { el.textContent = text || ''; el.className = 'msg' + (error ? ' error' : ''); } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const on = (id, event, fn) => { const el = $(id); if (el) el.addEventListener(event, fn); };
  const click = (id, fn) => on(id, 'click', () => { try { const r = fn(); if (r && r.catch) r.catch(e => msg(e.message || String(e), true)); } catch (e) { msg(e.message || String(e), true); } });
  const sample = (id, text) => click(id, () => { const el = $('input'); if (el) { el.value = text; el.dispatchEvent(new Event('input', {bubbles:true})); } msg('已填入示例'); });
  const download = (name, href) => { const a = document.createElement('a'); a.href = href; a.download = name; a.click(); };
  const tool = document.body.dataset.tool;
  if (!tool) return;

  const handlers = {
    'json-format'() {
      sample('sampleBtn', '{"name":"YunTai","tools":["JSON","Base64"],"free":true,"count":26}');
      const parse = () => JSON.parse(val('input'));
      click('formatBtn', () => { setOut('output', JSON.stringify(parse(), null, Number(val('indent') || 2))); msg('JSON 有效，已格式化'); });
      click('minifyBtn', () => { setOut('output', JSON.stringify(parse())); msg('已压缩为一行'); });
      click('validateBtn', () => { const v = parse(); setOut('output', '✓ JSON 格式有效\n类型：' + (Array.isArray(v) ? '数组，长度 ' + v.length : typeof v)); msg('校验通过'); });
    },
    'base64'() {
      sample('sampleBtn', 'YunTai');
      click('encodeBtn', () => { setOut('output', btoa(String.fromCharCode(...new TextEncoder().encode(val('input'))))); msg('已编码'); });
      click('decodeBtn', () => {
        const bin = atob(val('input').trim().replace(/\s/g, ''));
        setOut('output', new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)))); msg('已解码');
      });
    },
    'url-codec'() {
      sample('sampleBtn', 'https://yuntai.dpdns.org/?q=免费 工具&from=分享');
      click('encodeBtn', () => setOut('output', val('mode') === 'full' ? encodeURI(val('input')) : encodeURIComponent(val('input'))));
      click('decodeBtn', () => setOut('output', val('mode') === 'full' ? decodeURI(val('input')) : decodeURIComponent(val('input'))));
    },
    'jwt-decode'() {
      click('runBtn', () => {
        const parts = val('input').trim().split('.');
        if (parts.length !== 3) throw new Error('JWT 应由三段组成，请检查是否复制完整');
        const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')), c => c.charCodeAt(0))));
        const head = dec(parts[0]), payload = dec(parts[1]);
        let extra = '';
        if (payload.exp) extra = '\n\n过期时间：' + new Date(payload.exp * 1000).toLocaleString('zh-CN') + (payload.exp * 1000 < Date.now() ? '（已过期）' : '（未过期）');
        setOut('output', 'Header：\n' + JSON.stringify(head, null, 2) + '\n\nPayload：\n' + JSON.stringify(payload, null, 2) + extra + '\n\n注意：本工具只解码，不验证签名真伪。');
        msg('解码完成，内容未上传');
      });
    },
    'hash'() {
      click('runBtn', async () => {
        const buf = await crypto.subtle.digest(val('algo'), new TextEncoder().encode(val('input')));
        setOut('output', [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,'0')).join(''));
        msg(val('algo') + ' 计算完成');
      });
    },
    'uuid'() {
      const gen = () => {
        const n = Math.min(100, Math.max(1, Number(val('count') || 5)));
        setOut('output', Array.from({length:n}, () => crypto.randomUUID()).join('\n'));
        msg('已生成 ' + n + ' 个 UUID');
      };
      click('runBtn', gen); gen();
    },
    'timestamp'() {
      const tick = () => { if ($('nowSec')) $('nowSec').textContent = Math.floor(Date.now()/1000); if ($('nowMs')) $('nowMs').textContent = Date.now(); };
      tick(); setInterval(tick, 1000);
      click('toDateBtn', () => {
        let n = Number(val('input').trim());
        if (!Number.isFinite(n)) throw new Error('请输入数字时间戳');
        if (Math.abs(n) < 1e12) n *= 1000;
        const d = new Date(n);
        setOut('output', '本地时间：' + d.toLocaleString('zh-CN', {hour12:false}) + '\nUTC 时间：' + d.toISOString() + '\n星期：' + '日一二三四五六'[d.getDay()]);
      });
      click('toStampBtn', () => {
        const d = new Date(val('dateInput'));
        if (isNaN(d)) throw new Error('请选择日期时间');
        setOut('output', '秒级时间戳：' + Math.floor(d.getTime()/1000) + '\n毫秒时间戳：' + d.getTime());
      });
    },
    'regex'() {
      sample('sampleBtn', '订单号 YT-2026-001，金额 128.50 元；订单号 YT-2026-002，金额 99.00 元');
      if ($('pattern') && !$('pattern').value) $('pattern').value = 'YT-\\d+-\\d+';
      click('runBtn', () => {
        const flags = val('flags') || 'g';
        const re = new RegExp(val('pattern'), flags.includes('g') ? flags : flags + 'g');
        const text = val('input');
        const matches = [...text.matchAll(re)];
        $('output').innerHTML = esc(text).replace(re, m => '<mark>' + esc(m) + '</mark>');
        msg('共匹配 ' + matches.length + ' 处' + (matches.length ? '：' + matches.slice(0,20).map(m => m[0]).join('、') : ''));
      });
    },
    'csv-json'() {
      sample('sampleBtn', '名称,类别,价格\n"工具,箱",效率,0\n模型试用,AI,0');
      const parseCSV = text => {
        const rows = []; let row = [], cell = '', quoted = false;
        for (let i = 0; i < text.length; i++) {
          const c = text[i], next = text[i+1];
          if (quoted) {
            if (c === '"' && next === '"') { cell += '"'; i++; }
            else if (c === '"') quoted = false;
            else cell += c;
          } else if (c === '"') quoted = true;
          else if (c === ',') { row.push(cell); cell = ''; }
          else if (c === '\n') { row.push(cell.replace(/\r$/,'')); rows.push(row); row = []; cell = ''; }
          else cell += c;
        }
        if (cell || row.length) { row.push(cell.replace(/\r$/,'')); rows.push(row); }
        return rows.filter(r => r.some(x => x !== ''));
      };
      click('runBtn', () => {
        const rows = parseCSV(val('input').trim());
        if (rows.length < 2) throw new Error('至少需要表头和一行数据');
        const head = rows[0];
        const data = rows.slice(1).map(r => Object.fromEntries(head.map((h,i) => [h, r[i] ?? ''])));
        setOut('output', JSON.stringify(data, null, 2)); msg('已转换 ' + data.length + ' 行');
      });
    },
    'html-entity'() {
      sample('sampleBtn', '<div class="box">YunTai & 工具</div>');
      click('encodeBtn', () => setOut('output', esc(val('input'))));
      click('decodeBtn', () => { const t = document.createElement('textarea'); t.innerHTML = val('input'); setOut('output', t.value); });
    },
    'word-count'() {
      const update = () => {
        const t = val('input');
        const stats = {
          chars: t.length,
          noSpace: t.replace(/\s/g,'').length,
          chinese: (t.match(/[\u4e00-\u9fff]/g) || []).length,
          words: (t.match(/[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*/g) || []).length,
          lines: t ? t.split(/\n/).length : 0,
          paragraphs: t.trim() ? t.trim().split(/\n\s*\n/).length : 0
        };
        Object.entries(stats).forEach(([k,v]) => { if ($('stat-'+k)) $('stat-'+k).textContent = v; });
        if ($('stat-read')) $('stat-read').textContent = Math.max(1, Math.ceil((stats.chinese + stats.words) / 400)) + ' 分钟';
      };
      on('input', 'input', update); update();
    },
    'text-dedupe'() {
      sample('sampleBtn', '苹果\n香蕉\n苹果\n橙子\n香蕉\n葡萄');
      click('runBtn', () => {
        let lines = val('input').split(/\n/);
        if ($('trim').checked) lines = lines.map(x => x.trim());
        if ($('removeEmpty').checked) lines = lines.filter(Boolean);
        const seen = new Set();
        lines = lines.filter(x => { const k = $('ignoreCase').checked ? x.toLowerCase() : x; if (seen.has(k)) return false; seen.add(k); return true; });
        if (val('sort') === 'asc') lines.sort((a,b) => a.localeCompare(b, 'zh-CN'));
        if (val('sort') === 'desc') lines.sort((a,b) => b.localeCompare(a, 'zh-CN'));
        setOut('output', lines.join('\n')); msg('处理后共 ' + lines.length + ' 行');
      });
    },
    'case-convert'() {
      sample('sampleBtn', 'YunTai free tools are useful');
      const words = s => s.replace(/([a-z0-9])([A-Z])/g,'$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean);
      const map = {
        upper: s => s.toUpperCase(), lower: s => s.toLowerCase(),
        title: s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()),
        sentence: s => s.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, c => c.toUpperCase()),
        snake: s => words(s).join('_').toLowerCase(), kebab: s => words(s).join('-').toLowerCase(),
        camel: s => words(s).map((w,i) => i ? w[0].toUpperCase()+w.slice(1).toLowerCase() : w.toLowerCase()).join(''),
        pascal: s => words(s).map(w => w[0].toUpperCase()+w.slice(1).toLowerCase()).join('')
      };
      document.querySelectorAll('[data-case]').forEach(btn => btn.addEventListener('click', () => setOut('output', map[btn.dataset.case](val('input')))));
    },
    'markdown-preview'() {
      sample('sampleBtn', '# YunTai\n\n免费、好用、**不上传数据**。\n\n- JSON 格式化\n- 图片压缩\n- 强密码生成\n\n> 打开就能用。');
      const render = () => {
        let html = esc(val('input'))
          .replace(/^### (.*)$/gm,'<h3>$1</h3>').replace(/^## (.*)$/gm,'<h2>$1</h2>').replace(/^# (.*)$/gm,'<h1>$1</h1>')
          .replace(/^&gt; (.*)$/gm,'<blockquote>$1</blockquote>')
          .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>')
          .replace(/`([^`]+)`/g,'<code>$1</code>')
          .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
          .replace(/^- (.*)$/gm,'<li>$1</li>');
        html = html.split(/\n{2,}/).map(block => /^<(h\d|blockquote|li)/.test(block.trim()) ? block.replace(/\n/g,'<br>') : '<p>' + block.replace(/\n/g,'<br>') + '</p>').join('');
        $('output').innerHTML = html || '<span style="color:var(--muted)">预览会显示在这里</span>';
      };
      on('input', 'input', render); render();
    },
    'text-diff'() {
      click('runBtn', () => {
        const a = val('inputA').split('\n'), b = val('inputB').split('\n');
        if (a.length > 600 || b.length > 600) throw new Error('为保证流畅，每边最多 600 行');
        const dp = Array.from({length:a.length+1}, () => new Uint16Array(b.length+1));
        for (let i=a.length-1;i>=0;i--) for (let j=b.length-1;j>=0;j--) dp[i][j] = a[i]===b[j] ? dp[i+1][j+1]+1 : Math.max(dp[i+1][j], dp[i][j+1]);
        let i=0,j=0; const lines=[];
        while (i<a.length && j<b.length) {
          if (a[i]===b[j]) lines.push('  ' + esc(a[i++])), j++;
          else if (dp[i+1][j] >= dp[i][j+1]) lines.push('<span class="diff-del">- ' + esc(a[i++]) + '</span>');
          else lines.push('<span class="diff-add">+ ' + esc(b[j++]) + '</span>');
        }
        while (i<a.length) lines.push('<span class="diff-del">- ' + esc(a[i++]) + '</span>');
        while (j<b.length) lines.push('<span class="diff-add">+ ' + esc(b[j++]) + '</span>');
        $('output').innerHTML = lines.join('\n'); msg('绿色为新增，红色为删除');
      });
    },
    'morse'() {
      const table = {A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',0:'-----',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.'};
      const reverse = Object.fromEntries(Object.entries(table).map(([k,v]) => [v,k]));
      sample('sampleBtn', 'HELLO YUNTAI');
      click('encodeBtn', () => setOut('output', val('input').toUpperCase().split('').map(c => c===' ' ? '/' : (table[c] || '')).filter(Boolean).join(' ')));
      click('decodeBtn', () => setOut('output', val('input').trim().split(/\s+/).map(c => c==='/' ? ' ' : (reverse[c] || '?')).join('')));
    },
    'image-compress'() {
      let objectUrl = '';
      const syncQ = () => { if ($('qualityVal')) $('qualityVal').textContent = val('quality') + '%'; };
      on('quality','input',syncQ); syncQ();
      click('runBtn', async () => {
        const file = $('file').files[0];
        if (!file) throw new Error('请先选择图片');
        const bmp = await createImageBitmap(file);
        const maxW = Number(val('maxWidth') || 0);
        const scale = maxW && bmp.width > maxW ? maxW / bmp.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
        canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
        const type = val('format');
        const blob = await new Promise(r => canvas.toBlob(r, type, Number(val('quality'))/100));
        if (!blob) throw new Error('浏览器不支持该输出格式');
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = URL.createObjectURL(blob);
        const img = $('preview'); img.src = objectUrl; img.style.display = 'block';
        const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
        $('downloadBtn').disabled = false;
        $('downloadBtn').onclick = () => download('yuntai-compressed.' + ext, objectUrl);
        msg('原图 ' + (file.size/1024).toFixed(1) + ' KB → 压缩后 ' + (blob.size/1024).toFixed(1) + ' KB，尺寸 ' + canvas.width + '×' + canvas.height);
      });
    },
    'image-base64'() {
      on('file','change', () => {
        const file = $('file').files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          setOut('output', reader.result);
          const img = $('preview'); img.src = reader.result; img.style.display = 'block';
          msg('转换完成，共 ' + reader.result.length.toLocaleString() + ' 个字符');
        };
        reader.readAsDataURL(file);
      });
      click('previewBtn', () => {
        const text = val('input').trim();
        if (!text.startsWith('data:image/')) throw new Error('请粘贴以 data:image/ 开头的 Base64');
        const img = $('preview'); img.src = text; img.style.display = 'block'; msg('已预览');
      });
    },
    'color-convert'() {
      const convert = () => {
        let hex = val('hex').trim().replace('#','');
        if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.split('').map(c => c+c).join('');
        if (!/^[0-9a-f]{6}$/i.test(hex)) throw new Error('请输入 3 位或 6 位 HEX 颜色');
        const r = parseInt(hex.slice(0,2),16), g = parseInt(hex.slice(2,4),16), b = parseInt(hex.slice(4,6),16);
        const max = Math.max(r,g,b)/255, min = Math.min(r,g,b)/255, l = (max+min)/2;
        let h = 0, s = 0;
        if (max !== min) {
          const d = max-min; s = l > .5 ? d/(2-max-min) : d/(max+min);
          const R=r/255,G=g/255,B=b/255;
          h = max===R ? (G-B)/d+(G<B?6:0) : max===G ? (B-R)/d+2 : (R-G)/d+4; h *= 60;
        }
        $('picker').value = '#' + hex.toLowerCase();
        $('swatch').style.background = '#' + hex;
        setOut('output', 'HEX：#' + hex.toUpperCase() + '\nRGB：rgb(' + r + ', ' + g + ', ' + b + ')\nHSL：hsl(' + Math.round(h) + ', ' + Math.round(s*100) + '%, ' + Math.round(l*100) + '%)');
      };
      on('picker','input', () => { $('hex').value = val('picker'); try{convert()}catch(e){msg(e.message,true)} });
      click('runBtn', convert); convert();
    },
    'palette'() {
      const hsl = (h,s,l) => 'hsl(' + ((h%360)+360)%360 + ' ' + s + '% ' + l + '%)';
      const gen = () => {
        const base = Math.floor(Math.random()*360);
        const colors = [0,32,150,180,210].map((offset,i) => hsl(base+offset, 68 - i*4, 48 + (i%3)*9));
        $('swatches').innerHTML = colors.map(c => '<div class="swatch" data-color="' + c + '" style="background:' + c + '">' + c + '<small>点击复制</small></div>').join('');
        document.querySelectorAll('.swatch').forEach(el => el.addEventListener('click', async () => {
          await navigator.clipboard.writeText(el.dataset.color); window.ytToast && ytToast('已复制 ' + el.dataset.color);
        }));
        setOut('output', colors.join('\n'));
      };
      click('runBtn', gen); gen();
    },
    'password'() {
      const sync = () => { if ($('lengthVal')) $('lengthVal').textContent = val('length') + ' 位'; };
      on('length','input',sync); sync();
      const gen = () => {
        let chars = '';
        if ($('lower').checked) chars += 'abcdefghjkmnpqrstuvwxyz';
        if ($('upper').checked) chars += 'ABCDEFGHJKMNPQRSTUVWXYZ';
        if ($('digits').checked) chars += '23456789';
        if ($('symbols').checked) chars += '!@#$%^&*()-_=+[]{};:,.?';
        if (!chars) throw new Error('至少选择一种字符');
        const len = Number(val('length')), count = Math.min(20, Math.max(1, Number(val('count') || 5)));
        const rand = new Uint32Array(len * count); crypto.getRandomValues(rand);
        const list = [];
        for (let i=0;i<count;i++) list.push(Array.from({length:len}, (_,j) => chars[rand[i*len+j] % chars.length]).join(''));
        setOut('output', list.join('\n'));
        msg('熵约 ' + Math.round(len * Math.log2(chars.length)) + ' bits，密码只在本机生成');
      };
      click('runBtn', gen); gen();
    },
    'random'() {
      click('runBtn', () => {
        const min = Math.ceil(Number(val('min'))), max = Math.floor(Number(val('max')));
        const count = Math.min(100, Math.max(1, Number(val('count') || 1)));
        if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) throw new Error('请检查最小值和最大值');
        if ($('unique').checked && count > max-min+1) throw new Error('不重复时，数量不能超过范围大小');
        const result = [];
        while (result.length < count) {
          const n = min + Math.floor(Math.random() * (max-min+1));
          if (!$('unique').checked || !result.includes(n)) result.push(n);
        }
        setOut('output', result.join('、')); msg('已生成 ' + count + ' 个随机数');
      });
      click('pickBtn', () => {
        const names = val('names').split(/\n/).map(x => x.trim()).filter(Boolean);
        if (!names.length) throw new Error('请先输入名单，每行一个');
        setOut('output', '🎉 抽中：' + names[Math.floor(Math.random()*names.length)]);
      });
    },
    'unit-convert'() {
      const units = {
        length:{label:'长度',base:'米',items:{毫米:.001,厘米:.01,米:1,千米:1000,英寸:.0254,英尺:.3048,英里:1609.344}},
        weight:{label:'重量',base:'千克',items:{克:.001,千克:1,吨:1000,斤:.5,磅:.45359237}},
        data:{label:'数据',base:'字节',items:{字节:1,KB:1024,MB:1024**2,GB:1024**3,TB:1024**4}},
        area:{label:'面积',base:'平方米',items:{平方米:1,亩:666.6667,公顷:10000,平方千米:1e6,平方英尺:.092903}},
        volume:{label:'体积',base:'升',items:{毫升:.001,升:1,立方米:1000,加仑:3.78541}}
      };
      const fill = () => {
        const cat = val('category');
        if (cat === 'temp') {
          $('fromUnit').innerHTML = $('toUnit').innerHTML = '<option>摄氏度</option><option>华氏度</option><option>开尔文</option>';
          $('toUnit').selectedIndex = 1; return;
        }
        const names = Object.keys(units[cat].items);
        $('fromUnit').innerHTML = $('toUnit').innerHTML = names.map(n => '<option>' + n + '</option>').join('');
        $('toUnit').selectedIndex = Math.min(2, names.length-1);
      };
      on('category','change',fill); fill();
      click('runBtn', () => {
        const n = Number(val('amount'));
        if (!Number.isFinite(n)) throw new Error('请输入数字');
        let result;
        if (val('category') === 'temp') {
          const toC = v => val('fromUnit')==='摄氏度' ? v : val('fromUnit')==='华氏度' ? (v-32)*5/9 : v-273.15;
          const c = toC(n);
          result = val('toUnit')==='摄氏度' ? c : val('toUnit')==='华氏度' ? c*9/5+32 : c+273.15;
        } else {
          const items = units[val('category')].items;
          result = n * items[val('fromUnit')] / items[val('toUnit')];
        }
        setOut('output', n + ' ' + val('fromUnit') + ' = ' + Number(result.toPrecision(10)) + ' ' + val('toUnit'));
      });
    },
    'date-calc'() {
      click('diffBtn', () => {
        const a = new Date(val('startDate')), b = new Date(val('endDate'));
        if (isNaN(a) || isNaN(b)) throw new Error('请选择两个日期');
        const days = Math.round((b-a)/86400000);
        setOut('output', '相差 ' + Math.abs(days) + ' 天' + (days < 0 ? '（结束日期更早）' : '') + '\n约 ' + (Math.abs(days)/7).toFixed(1) + ' 周');
      });
      click('addBtn', () => {
        const d = new Date(val('baseDate'));
        if (isNaN(d)) throw new Error('请选择基准日期');
        d.setDate(d.getDate() + Number(val('days') || 0));
        setOut('output', '结果日期：' + d.toLocaleDateString('zh-CN', {year:'numeric',month:'long',day:'numeric',weekday:'long'}));
      });
    },
    'bmi'() {
      click('runBtn', () => {
        const h = Number(val('height'))/100, w = Number(val('weight'));
        if (!h || !w) throw new Error('请输入身高和体重');
        const bmi = w/(h*h);
        const level = bmi < 18.5 ? '偏瘦' : bmi < 24 ? '正常' : bmi < 28 ? '超重' : '肥胖';
        setOut('output', 'BMI：' + bmi.toFixed(1) + '（' + level + '）\n健康体重范围约：' + (18.5*h*h).toFixed(1) + '–' + (24*h*h).toFixed(1) + ' kg\n\nBMI 只是粗略参考，不替代医生判断。');
      });
    },
    'loan'() {
      click('runBtn', () => {
        const principal = Number(val('principal')) * 10000;
        const monthlyRate = Number(val('rate'))/100/12;
        const months = Number(val('years'))*12;
        if (!principal || !months || monthlyRate < 0) throw new Error('请检查贷款金额、利率和年限');
        if (val('method') === 'equal-payment') {
          const pay = monthlyRate === 0 ? principal/months : principal*monthlyRate*Math.pow(1+monthlyRate,months)/(Math.pow(1+monthlyRate,months)-1);
          setOut('output', '每月还款：' + pay.toFixed(2) + ' 元\n还款总额：' + (pay*months).toFixed(2) + ' 元\n总利息：' + (pay*months-principal).toFixed(2) + ' 元');
        } else {
          const base = principal/months;
          const first = base + principal*monthlyRate;
          const last = base + base*monthlyRate;
          const interest = (principal + base) * monthlyRate * months / 2;
          setOut('output', '首月还款：' + first.toFixed(2) + ' 元\n末月还款：' + last.toFixed(2) + ' 元\n每月递减：' + (base*monthlyRate).toFixed(2) + ' 元\n总利息：' + interest.toFixed(2) + ' 元');
        }
      });
    },
    'qr-code'() {
      let dataUrl = '';
      const gen = () => {
        const text = val('input').trim();
        if (!text) throw new Error('请输入链接或文字');
        if (typeof qrcode !== 'function') throw new Error('二维码库加载中，请稍后再试');
        const level = val('qrLevel') || 'M';
        let qr = null;
        for (let type = 0; type <= 40; type++) {
          try { qr = qrcode(type, level); qr.addData(text, 'Byte'); qr.make(); break; }
          catch (e) { qr = null; }
        }
        if (!qr) throw new Error('内容太长，换短一点的链接或降低容错率');
        const size = Number(val('qrSize') || 512);
        const count = qr.getModuleCount();
        const quiet = 4;
        const cell = Math.max(1, Math.floor(size / (count + quiet * 2)));
        const dim = cell * (count + quiet * 2);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = dim;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, dim, dim);
        ctx.fillStyle = '#111116';
        for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) {
          if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
        }
        dataUrl = canvas.toDataURL('image/png');
        const img = $('preview'); img.src = dataUrl; img.style.display = 'block';
        $('downloadBtn').disabled = false;
        msg('二维码已生成，' + dim + '×' + dim + 'px');
      };
      click('runBtn', gen);
      click('downloadBtn', () => { if (dataUrl) download('yuntai-qrcode.png', dataUrl); });
      on('qrFile', 'change', async () => {
        const file = $('qrFile').files[0];
        if (!file) return;
        if (!('BarcodeDetector' in window)) {
          setOut('output', '当前浏览器不支持二维码识别（建议用 Chrome 或安卓浏览器）。生成二维码不受影响。');
          return;
        }
        try {
          const bitmap = await createImageBitmap(file);
          const detector = new BarcodeDetector({ formats: ['qr_code'] });
          const codes = await detector.detect(bitmap);
          setOut('output', codes.length ? codes.map(c => c.rawValue).join('\n') : '没有识别到二维码，换一张清晰、正对的图试试');
          msg(codes.length ? '识别成功' : '未识别到二维码');
        } catch (e) { msg(e.message || String(e), true); }
      });
    },
    'image-convert'() {
      let blobUrl = '', outName = 'converted.png';
      const loadImage = file => new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('图片读取失败，换一张试试'));
        img.src = URL.createObjectURL(file);
      });
      const toBmp = canvas => {
        const w = canvas.width, h = canvas.height;
        const ctx = canvas.getContext('2d');
        const data = ctx.getImageData(0, 0, w, h).data;
        const rowSize = Math.ceil(w * 3 / 4) * 4;
        const fileSize = 54 + rowSize * h;
        const buf = new ArrayBuffer(fileSize);
        const view = new DataView(buf);
        view.setUint8(0, 0x42); view.setUint8(1, 0x4D);
        view.setUint32(2, fileSize, true); view.setUint32(10, 54, true);
        view.setUint32(14, 40, true); view.setInt32(18, w, true); view.setInt32(22, h, true);
        view.setUint16(26, 1, true); view.setUint16(28, 24, true);
        view.setUint32(34, rowSize * h, true);
        const bytes = new Uint8Array(buf);
        for (let y = 0; y < h; y++) {
          const srcRow = (h - 1 - y) * w * 4;
          const dstRow = 54 + y * rowSize;
          for (let x = 0; x < w; x++) {
            const s = srcRow + x * 4, d = dstRow + x * 3;
            bytes[d] = data[s + 2]; bytes[d + 1] = data[s + 1]; bytes[d + 2] = data[s];
          }
        }
        return new Blob([buf], { type: 'image/bmp' });
      };
      click('runBtn', async () => {
        const file = $('file').files[0];
        if (!file) throw new Error('先选择一张图片');
        const img = await loadImage(file);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (val('format') === 'image/jpeg' || val('format') === 'image/bmp') {
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        const format = val('format');
        const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/bmp': 'bmp' }[format];
        outName = file.name.replace(/\.[^.]+$/, '') + '.' + ext;
        const blob = format === 'image/bmp' ? toBmp(canvas)
          : await new Promise(res => canvas.toBlob(res, format, Number(val('quality') || 92) / 100));
        if (!blob) throw new Error('当前浏览器不支持转成这个格式');
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        blobUrl = URL.createObjectURL(blob);
        const preview = $('preview'); preview.src = blobUrl; preview.style.display = 'block';
        $('downloadBtn').disabled = false;
        msg('转换完成：' + canvas.width + '×' + canvas.height + '，约 ' + Math.max(1, Math.round(blob.size / 1024)) + ' KB');
      });
      click('downloadBtn', () => { if (blobUrl) download(outName, blobUrl); });
    },
    'pdf-tools'() {
      const savePdf = async (doc, name) => {
        const bytes = await doc.save();
        const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        download(name, url);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      };
      const needLib = () => {
        if (!window.PDFLib) throw new Error('PDF 库加载中，请稍后再试');
        return window.PDFLib.PDFDocument;
      };
      click('mergeBtn', async () => {
        const files = [...$('pdfFiles').files];
        if (files.length < 2) throw new Error('合并至少选择 2 个 PDF');
        const PDFDocument = needLib();
        const merged = await PDFDocument.create();
        let total = 0;
        for (const file of files) {
          const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
          const pages = await merged.copyPages(src, src.getPageIndices());
          pages.forEach(p => merged.addPage(p));
          total += src.getPageCount();
        }
        await savePdf(merged, 'yuntai-merged.pdf');
        setOut('output', '已合并 ' + files.length + ' 个 PDF，共 ' + total + ' 页，开始下载。');
        msg('合并完成，文件未上传');
      });
      click('splitBtn', async () => {
        const file = $('splitFile').files[0];
        if (!file) throw new Error('先选择要拆分的 PDF');
        const PDFDocument = needLib();
        const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const count = src.getPageCount();
        const spec = val('pages').trim();
        let indices = [];
        if (!spec) {
          for (let i = 0; i < count; i++) {
            const doc = await PDFDocument.create();
            const [page] = await doc.copyPages(src, [i]);
            doc.addPage(page);
            await savePdf(doc, 'page-' + (i + 1) + '.pdf');
          }
          setOut('output', '已逐页拆分 ' + count + ' 页，浏览器会逐个下载，请允许本站下载多个文件。');
          return;
        }
        spec.split(/[,，]/).forEach(part => {
          const m = part.trim().match(/^(\d+)(?:\s*[-~]\s*(\d+))?$/);
          if (!m) throw new Error('页码格式不对，例如 1,3,5-8');
          const from = Number(m[1]), to = m[2] ? Number(m[2]) : from;
          for (let p = from; p <= to; p++) if (p >= 1 && p <= count) indices.push(p - 1);
        });
        indices = [...new Set(indices)];
        if (!indices.length) throw new Error('页码超出范围，这个 PDF 共 ' + count + ' 页');
        const doc = await PDFDocument.create();
        const pages = await doc.copyPages(src, indices);
        pages.forEach(p => doc.addPage(p));
        await savePdf(doc, 'yuntai-pages.pdf');
        setOut('output', '已提取 ' + indices.length + ' 页（共 ' + count + ' 页），开始下载。');
        msg('拆分完成，文件未上传');
      });
      click('imgPdfBtn', async () => {
        const files = [...$('imgFiles').files];
        if (!files.length) throw new Error('先选择 JPG 或 PNG 图片');
        const PDFDocument = needLib();
        const doc = await PDFDocument.create();
        for (const file of files) {
          const bytes = await file.arrayBuffer();
          const image = file.type === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
          const page = doc.addPage([image.width, image.height]);
          page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
        }
        await savePdf(doc, 'yuntai-images.pdf');
        setOut('output', '已把 ' + files.length + ' 张图片转成 PDF，开始下载。');
        msg('转换完成，文件未上传');
      });
    },
    'exif'() {
      let cleanUrl = '';
      const parseExif = buffer => {
        const view = new DataView(buffer);
        if (view.getUint16(0) !== 0xFFD8) return null;
        let offset = 2;
        while (offset < view.byteLength - 4) {
          const marker = view.getUint16(offset);
          const length = view.getUint16(offset + 2);
          if (marker === 0xFFE1 && view.getUint32(offset + 4) === 0x45786966) {
            const tiff = offset + 10;
            const little = view.getUint16(tiff) === 0x4949;
            const u16 = o => view.getUint16(o, little);
            const u32 = o => view.getUint32(o, little);
            const tags = {};
            const readIfd = (ifdOffset, store) => {
              const entries = u16(tiff + ifdOffset);
              for (let i = 0; i < entries; i++) {
                const entry = tiff + ifdOffset + 2 + i * 12;
                const tag = u16(entry), type = u16(entry + 2), num = u32(entry + 4);
                const sizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
                const total = (sizes[type] || 1) * num;
                const valueOffset = total <= 4 ? entry + 8 : tiff + u32(entry + 8);
                if (type === 2) {
                  let text = '';
                  for (let j = 0; j < num - 1; j++) text += String.fromCharCode(view.getUint8(valueOffset + j));
                  store[tag] = text.trim();
                } else if (type === 3) store[tag] = u16(valueOffset);
                else if (type === 4 || type === 9) store[tag] = u32(valueOffset);
                else if (type === 5 || type === 10) {
                  const vals = [];
                  for (let j = 0; j < num; j++) vals.push(u32(valueOffset + j * 8) / Math.max(1, u32(valueOffset + j * 8 + 4)));
                  store[tag] = vals;
                }
              }
            };
            readIfd(u32(tiff + 4), tags);
            const exif = {}, gps = {};
            if (tags[0x8769]) readIfd(tags[0x8769], exif);
            if (tags[0x8825]) readIfd(tags[0x8825], gps);
            return { tags, exif, gps };
          }
          offset += 2 + length;
        }
        return null;
      };
      click('runBtn', async () => {
        const file = $('file').files[0];
        if (!file) throw new Error('先选择一张照片');
        const preview = $('preview');
        preview.src = URL.createObjectURL(file); preview.style.display = 'block';
        const info = parseExif(await file.arrayBuffer());
        const lines = ['文件：' + file.name + '（约 ' + Math.max(1, Math.round(file.size / 1024)) + ' KB）'];
        if (!info) {
          lines.push('没有读到 EXIF 信息（可能已被清除，或不是相机原图）。');
        } else {
          const t = info.tags, e = info.exif, g = info.gps;
          if (t[0x010F] || t[0x0110]) lines.push('相机：' + [t[0x010F], t[0x0110]].filter(Boolean).join(' '));
          if (e[0x9003] || t[0x0132]) lines.push('拍摄时间：' + (e[0x9003] || t[0x0132]));
          if (e[0xA002] && e[0xA003]) lines.push('尺寸：' + e[0xA002] + ' × ' + e[0xA003]);
          if (e[0x8827]) lines.push('ISO：' + e[0x8827]);
          if (Array.isArray(e[0x829D])) lines.push('光圈：f/' + e[0x829D][0].toFixed(1));
          if (Array.isArray(g[2]) && Array.isArray(g[4])) {
            const toDeg = v => (v[0] + v[1] / 60 + v[2] / 3600).toFixed(6);
            lines.push('⚠ GPS 位置：' + toDeg(g[2]) + '° ' + (g[1] || '') + ', ' + toDeg(g[4]) + '° ' + (g[3] || '') + '（发原图会暴露拍摄地点）');
          }
          if (lines.length === 1) lines.push('有 EXIF 段，但没有常见的相机/时间/GPS 字段。');
        }
        setOut('output', lines.join('\n'));
        $('cleanBtn').disabled = false;
        msg('读取完成，照片未上传');
      });
      click('cleanBtn', async () => {
        const file = $('file').files[0];
        if (!file) throw new Error('先选择一张照片');
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = resolve; img.onerror = reject;
          img.src = URL.createObjectURL(file);
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0);
        const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.95));
        if (cleanUrl) URL.revokeObjectURL(cleanUrl);
        cleanUrl = URL.createObjectURL(blob);
        download(file.name.replace(/\.[^.]+$/, '') + '-clean.jpg', cleanUrl);
        msg('已清除 EXIF 并下载，画质基本无损');
      });
    },
    'link-clean'() {
      sample('sampleBtn', '看看这个视频 https://www.bilibili.com/video/BV1xx411c7mD/?spm_id_from=333.337.search-card.all.click&vd_source=abcdef123456 分享给你');
      const trackers = /^(utm_|spm_|vd_source|share_|from_|ref_|source$|campaign|gclid|fbclid|igshid|si$|feature$|_t$|_r$|is_from_webapp|sender_device|web_id|mid$|u_code|share_token|tt_from|previous_page|share_medium|share_plat|share_session_id|share_source|share_tag|timestamp$|unique_k|enter_from|enter_method|from_source|from_spmid|from_source$)/i;
      click('runBtn', () => {
        const text = val('input');
        const found = text.match(/https?:\/\/[^\s，。；、"'）)]+/g) || [];
        if (!found.length) throw new Error('没有找到链接，把分享文案整段粘贴进来也可以');
        const cleaned = found.map(raw => {
          try {
            const url = new URL(raw);
            [...url.searchParams.keys()].forEach(k => { if (trackers.test(k)) url.searchParams.delete(k); });
            return url.toString();
          } catch { return raw; }
        });
        setOut('output', [...new Set(cleaned)].join('\n'));
        msg('已清洗 ' + cleaned.length + ' 条链接的跟踪参数');
      });
    },
    'video-audio'() {
      let audioUrl = '', audioName = 'yuntai-audio.wav';
      const encodeWav = buffer => {
        const channels = Math.min(2, buffer.numberOfChannels);
        const rate = buffer.sampleRate;
        const length = buffer.length * channels * 2 + 44;
        const out = new ArrayBuffer(length);
        const view = new DataView(out);
        const writeStr = (offset, str) => { for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i)); };
        writeStr(0, 'RIFF'); view.setUint32(4, length - 8, true); writeStr(8, 'WAVE');
        writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
        view.setUint16(22, channels, true); view.setUint32(24, rate, true);
        view.setUint32(28, rate * channels * 2, true); view.setUint16(32, channels * 2, true);
        view.setUint16(34, 16, true); writeStr(36, 'data'); view.setUint32(40, length - 44, true);
        const channelData = [];
        for (let c = 0; c < channels; c++) channelData.push(buffer.getChannelData(c));
        let offset = 44;
        for (let i = 0; i < buffer.length; i++) {
          for (let c = 0; c < channels; c++) {
            const sample = Math.max(-1, Math.min(1, channelData[c][i]));
            view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
            offset += 2;
          }
        }
        return new Blob([out], { type: 'audio/wav' });
      };
      click('runBtn', async () => {
        let arrayBuffer, baseName = 'yuntai-video';
        const file = $('file').files[0];
        const url = val('url').trim();
        if (file) {
          if (file.size > 300 * 1024 * 1024) throw new Error('文件超过 300MB，手机浏览器内存扛不住，请用电脑或先剪短');
          baseName = file.name.replace(/\.[^.]+$/, '');
          msg('正在读取视频…');
          arrayBuffer = await file.arrayBuffer();
        } else if (url) {
          if (!/^https?:\/\//i.test(url)) throw new Error('直链地址要以 http:// 或 https:// 开头');
          msg('正在下载直链视频…');
          let response;
          try { response = await fetch(url); }
          catch { throw new Error('直链下载失败：对方服务器不允许跨域，或这不是视频文件直链。平台分享链接请先保存成文件再上传'); }
          if (!response.ok) throw new Error('直链下载失败，状态码 ' + response.status);
          arrayBuffer = await response.arrayBuffer();
        } else {
          throw new Error('先选择视频文件，或粘贴自己的直链视频地址');
        }
        msg('正在解码提取音频，视频越长等得越久…');
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        let decoded;
        try { decoded = await ctx.decodeAudioData(arrayBuffer); }
        catch { throw new Error('解码失败：浏览器不支持这个视频的音频编码，换 MP4（AAC 音频）试试'); }
        const blob = encodeWav(decoded);
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        audioUrl = URL.createObjectURL(blob);
        audioName = baseName + '-audio.wav';
        const player = $('player');
        player.src = audioUrl; player.style.display = 'block';
        $('downloadBtn').disabled = false;
        const minutes = Math.floor(decoded.duration / 60), seconds = Math.round(decoded.duration % 60);
        setOut('output', '提取完成：时长 ' + minutes + ' 分 ' + seconds + ' 秒，' + decoded.numberOfChannels + ' 声道，WAV 约 ' + Math.max(1, Math.round(blob.size / 1024 / 1024 * 10) / 10) + ' MB。可以先播放确认，再下载。');
        msg('音频提取完成，文件未上传');
      });
      click('downloadBtn', () => { if (audioUrl) download(audioName, audioUrl); });
    },
    'image-pdf'() {
      click('runBtn', async () => {
        const files = [...$('imgFiles').files];
        if (!files.length) throw new Error('先选择 JPG 或 PNG 图片');
        if (!window.PDFLib) throw new Error('PDF 库加载中，请稍后再试');
        const { PDFDocument } = window.PDFLib;
        const doc = await PDFDocument.create();
        const a4 = val('pageSize') === 'a4';
        for (const file of files) {
          const bytes = await file.arrayBuffer();
          const image = file.type === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
          if (a4) {
            const pageW = 595.28, pageH = 841.89, margin = 36;
            const scale = Math.min((pageW - margin * 2) / image.width, (pageH - margin * 2) / image.height);
            const w = image.width * scale, h = image.height * scale;
            const page = doc.addPage([pageW, pageH]);
            page.drawImage(image, { x: (pageW - w) / 2, y: (pageH - h) / 2, width: w, height: h });
          } else {
            const page = doc.addPage([image.width, image.height]);
            page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
          }
        }
        const pdfBytes = await doc.save();
        const url = URL.createObjectURL(new Blob([pdfBytes], { type: 'application/pdf' }));
        download('yuntai-images.pdf', url);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        setOut('output', '已把 ' + files.length + ' 张图片合成 PDF（' + (a4 ? 'A4 页面' : '跟随图片大小') + '），开始下载。');
        msg('转换完成，图片未上传');
      });
    }
,
    'aes-encrypt'() {
      const enc = new TextEncoder(), dec = new TextDecoder();
      const b64 = bytes => { let bin=''; for (let i=0;i<bytes.length;i+=8192) bin += String.fromCharCode(...bytes.subarray(i,i+8192)); return btoa(bin); };
      const unb64 = str => Uint8Array.from(atob(str.replace(/\s/g,'')), c => c.charCodeAt(0));
      const derive = async (password, salt) => {
        const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
        return crypto.subtle.deriveKey(
          {name:'PBKDF2', salt, iterations:100000, hash:'SHA-256'},
          base, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
      };
      const need = () => {
        const text = val('input'), password = val('aesPassword');
        if (!text) throw new Error('请先输入内容');
        if (!password) throw new Error('请输入密码');
        return {text, password};
      };
      click('encryptBtn', async () => {
        const {text, password} = need();
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await derive(password, salt);
        const sealed = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv, tagLength:128}, key, enc.encode(text)));
        const data = sealed.subarray(0, sealed.length - 16);
        const tag = sealed.subarray(sealed.length - 16);
        const outBytes = new Uint8Array(16 + 12 + 16 + data.length);
        outBytes.set(salt, 0); outBytes.set(iv, 16); outBytes.set(tag, 28); outBytes.set(data, 44);
        setOut('output', b64(outBytes));
        msg('加密完成，密文只在本机生成');
      });
      click('decryptBtn', async () => {
        const {text, password} = need();
        let buf;
        try { buf = unb64(text.trim()); } catch (e) { throw new Error('密文不是有效的 Base64'); }
        if (buf.length < 44) throw new Error('密文太短，请检查是否复制完整');
        const salt = buf.subarray(0,16), iv = buf.subarray(16,28), tag = buf.subarray(28,44), data = buf.subarray(44);
        const key = await derive(password, salt);
        const sealed = new Uint8Array(data.length + 16);
        sealed.set(data, 0); sealed.set(tag, data.length);
        let plain;
        try {
          plain = await crypto.subtle.decrypt({name:'AES-GCM', iv, tagLength:128}, key, sealed);
        } catch (e) { throw new Error('解密失败：密码错误或密文被篡改'); }
        setOut('output', dec.decode(plain));
        msg('解密成功');
      });
    }

,
    'kinship'() {
      const NAMES={F:"爸爸",M:"妈妈",OB:"哥哥",YB:"弟弟",OS:"姐姐",YS:"妹妹",S:"儿子",D:"女儿",H:"丈夫",W:"妻子"};
      // 配偶称呼：某人的丈夫/妻子叫什么
      const SPOUSE={"爸爸":"妈妈（或继母）","妈妈":"爸爸（或继父）","爷爷":"奶奶","奶奶":"爷爷","外公":"外婆","外婆":"外公","曾祖父":"曾祖母","曾祖母":"曾祖父","曾外祖父":"曾外祖母","曾外祖母":"曾外祖父","高祖父":"高祖母","高祖母":"高祖父","伯父（大伯）":"伯母","伯父":"伯母","叔叔":"婶婶","姑妈":"姑父","姑姑":"姑父","大舅":"大舅妈","小舅":"小舅妈","舅舅":"舅妈","大姨":"大姨父","小姨":"小姨父","姨妈":"姨父","哥哥":"嫂子","弟弟":"弟媳","姐姐":"姐夫","妹妹":"妹夫","儿子":"儿媳","女儿":"女婿","孙子":"孙媳","孙女":"孙女婿","外孙":"外孙媳","外孙女":"外孙女婿","曾孙":"曾孙媳","曾孙女":"曾孙女婿","曾外孙":"曾外孙媳","曾外孙女":"曾外孙女婿","侄子":"侄媳","侄女":"侄女婿","外甥":"外甥媳","外甥女":"外甥女婿","堂兄":"堂嫂","堂弟":"堂弟媳","堂姐":"堂姐夫","堂妹":"堂妹夫","表兄":"表嫂","表弟":"表弟媳","表姐":"表姐夫","表妹":"表妹夫","伯公":"伯婆","叔公":"叔婆","姑婆":"姑公","舅公":"舅婆","姨婆":"姨公","公公":"婆婆","婆婆":"公公","岳父":"岳母","岳母":"岳父","大伯哥":"大嫂","小叔子":"小婶（弟媳）","大姑姐":"大姑夫","小姑子":"小姑夫","大舅哥":"大舅嫂","小舅子":"小舅媳（弟媳）","大姨姐":"大姨夫","小姨子":"小姨夫","嫂子":"哥哥","弟媳":"弟弟","姐夫":"姐姐","妹夫":"妹妹","儿媳":"儿子","女婿":"女儿","伯母":"伯父","婶婶":"叔叔","舅妈":"舅舅","大舅妈":"大舅","小舅妈":"小舅","姨父":"姨妈","大姨父":"大姨","小姨父":"小姨","姑父":"姑姑","堂嫂":"堂兄","堂弟媳":"堂弟","堂姐夫":"堂姐","堂妹夫":"堂妹","表嫂":"表兄","表弟媳":"表弟","表姐夫":"表姐","表妹夫":"表妹","侄媳":"侄子","侄女婿":"侄女","外甥媳":"外甥","外甥女婿":"外甥女","孙媳":"孙子","孙女婿":"孙女","亲家公":"亲家母","亲家母":"亲家公","丈夫":"我自己","妻子":"我自己","堂侄":"堂侄媳","堂侄女":"堂侄女婿","表侄":"表侄媳","表侄女":"表侄女婿","侄孙":"侄孙媳","侄孙女":"侄孙女婿","玄孙":"玄孙媳","玄孙女":"玄孙女婿","表伯":"表伯母","表叔":"表婶","堂伯":"堂伯母","堂叔":"堂婶","表姑":"表姑父","堂姑":"堂姑父","表舅":"表舅妈","表姨":"表姨父","表伯母":"表伯","表婶":"表叔","堂伯母":"堂伯","堂婶":"堂叔"};
      // 子女称呼：[儿子, 女儿]
      const CHILD={"我自己":["儿子","女儿"],"爸爸":["哥哥／弟弟","姐姐／妹妹"],"妈妈":["哥哥／弟弟","姐姐／妹妹"],"爷爷":["伯父／叔叔／爸爸","姑妈／姑姑"],"奶奶":["伯父／叔叔／爸爸","姑妈／姑姑"],"外公":["舅舅","姨妈／妈妈"],"外婆":["舅舅","姨妈／妈妈"],"曾祖父":["伯公／叔公／爷爷","姑婆"],"曾祖母":["伯公／叔公／爷爷","姑婆"],"曾外祖父":["舅公","姨婆／外婆"],"曾外祖母":["舅公","姨婆／外婆"],"高祖父":["曾伯公／曾祖父","曾姑婆"],"高祖母":["曾伯公／曾祖父","曾姑婆"],"伯父（大伯）":["堂兄／堂弟","堂姐／堂妹"],"伯父":["堂兄／堂弟","堂姐／堂妹"],"叔叔":["堂兄／堂弟","堂姐／堂妹"],"姑妈":["表兄／表弟","表姐／表妹"],"姑姑":["表兄／表弟","表姐／表妹"],"大舅":["表兄／表弟","表姐／表妹"],"小舅":["表兄／表弟","表姐／表妹"],"舅舅":["表兄／表弟","表姐／表妹"],"大姨":["表兄／表弟","表姐／表妹"],"小姨":["表兄／表弟","表姐／表妹"],"姨妈":["表兄／表弟","表姐／表妹"],"哥哥":["侄子","侄女"],"弟弟":["侄子","侄女"],"姐姐":["外甥","外甥女"],"妹妹":["外甥","外甥女"],"儿子":["孙子","孙女"],"女儿":["外孙","外孙女"],"孙子":["曾孙","曾孙女"],"孙女":["曾孙","曾孙女"],"外孙":["曾外孙","曾外孙女"],"外孙女":["曾外孙","曾外孙女"],"曾孙":["玄孙","玄孙女"],"曾孙女":["玄孙","玄孙女"],"曾外孙":["玄外孙","玄外孙女"],"曾外孙女":["玄外孙","玄外孙女"],"玄孙":["来孙","来孙女"],"侄子":["侄孙","侄孙女"],"侄女":["侄孙","侄孙女"],"外甥":["外甥孙","外甥孙女"],"外甥女":["外甥孙","外甥孙女"],"堂兄":["堂侄","堂侄女"],"堂弟":["堂侄","堂侄女"],"堂姐":["堂侄","堂侄女"],"堂妹":["堂侄","堂侄女"],"表兄":["表侄","表侄女"],"表弟":["表侄","表侄女"],"表姐":["表侄","表侄女"],"表妹":["表侄","表侄女"],"伯公":["堂伯／堂叔","堂姑"],"叔公":["堂伯／堂叔","堂姑"],"姑婆":["表伯／表叔","表姑"],"舅公":["表舅","表姨"],"姨婆":["表舅","表姨"],"公公":["丈夫／大伯哥／小叔子","大姑姐／小姑子"],"婆婆":["丈夫／大伯哥／小叔子","大姑姐／小姑子"],"岳父":["大舅哥／小舅子","大姨姐／小姨子／妻子"],"岳母":["大舅哥／小舅子","大姨姐／小姨子／妻子"],"丈夫":["儿子","女儿"],"妻子":["儿子","女儿"],"嫂子":["侄子","侄女"],"弟媳":["侄子","侄女"],"姐夫":["外甥","外甥女"],"妹夫":["外甥","外甥女"],"儿媳":["孙子","孙女"],"女婿":["外孙","外孙女"],"伯母":["堂兄／堂弟","堂姐／堂妹"],"婶婶":["堂兄／堂弟","堂姐／堂妹"],"舅妈":["表兄／表弟","表姐／表妹"],"姨父":["表兄／表弟","表姐／表妹"],"姑父":["表兄／表弟","表姐／表妹"],"堂嫂":["堂侄","堂侄女"],"表嫂":["表侄","表侄女"],"侄媳":["侄孙","侄孙女"],"大伯哥":["侄子","侄女"],"小叔子":["侄子","侄女"],"大姑姐":["外甥","外甥女"],"小姑子":["外甥","外甥女"],"大舅哥":["外甥","外甥女"],"小舅子":["外甥","外甥女"],"大姨姐":["外甥","外甥女"],"小姨子":["外甥","外甥女"],"堂侄":["堂侄孙","堂侄孙女"],"表侄":["表侄孙","表侄孙女"],"侄孙":["侄曾孙","侄曾孙女"],"侄女婿":["侄外孙","侄外孙女"],"外甥女婿":["外甥外孙","外甥外孙女"],"孙女婿":["曾孙","曾孙女"],"外孙女婿":["曾外孙","曾外孙女"],"表伯":["表堂兄／表堂弟","表堂姐／表堂妹"],"表叔":["表堂兄／表堂弟","表堂姐／表堂妹"],"堂伯":["堂兄／堂弟","堂姐／堂妹"],"堂叔":["堂兄／堂弟","堂姐／堂妹"],"表姑":["表兄／表弟","表姐／表妹"],"堂姑":["表兄／表弟","表姐／表妹"],"表舅":["表兄／表弟","表姐／表妹"],"表姨":["表兄／表弟","表姐／表妹"]};
      // 父母称呼：[爸爸, 妈妈]
      const PARENT={"爸爸":["爷爷","奶奶"],"妈妈":["外公","外婆"],"爷爷":["曾祖父","曾祖母"],"奶奶":["曾外祖父","曾外祖母"],"外公":["曾外祖父","曾外祖母"],"外婆":["曾外祖父","曾外祖母"],"曾祖父":["高祖父","高祖母"],"曾祖母":["高祖父","高祖母"],"曾外祖父":["高祖父","高祖母"],"曾外祖母":["高祖父","高祖母"],"高祖父":["天祖父","天祖母"],"伯父（大伯）":["爷爷","奶奶"],"伯父":["爷爷","奶奶"],"叔叔":["爷爷","奶奶"],"姑妈":["爷爷","奶奶"],"姑姑":["爷爷","奶奶"],"大舅":["外公","外婆"],"小舅":["外公","外婆"],"舅舅":["外公","外婆"],"大姨":["外公","外婆"],"小姨":["外公","外婆"],"姨妈":["外公","外婆"],"哥哥":["爸爸","妈妈"],"弟弟":["爸爸","妈妈"],"姐姐":["爸爸","妈妈"],"妹妹":["爸爸","妈妈"],"儿子":["我自己（或丈夫）","我自己（或妻子）"],"女儿":["我自己（或丈夫）","我自己（或妻子）"],"孙子":["儿子","儿媳"],"孙女":["儿子","儿媳"],"外孙":["女儿","女婿"],"外孙女":["女儿","女婿"],"曾孙":["孙子","孙媳"],"曾孙女":["孙子","孙媳"],"曾外孙":["外孙","外孙媳"],"侄子":["哥哥／弟弟","嫂子／弟媳"],"侄女":["哥哥／弟弟","嫂子／弟媳"],"外甥":["姐姐／妹妹","姐夫／妹夫"],"外甥女":["姐姐／妹妹","姐夫／妹夫"],"堂兄":["伯父／叔叔","伯母／婶婶"],"堂弟":["伯父／叔叔","伯母／婶婶"],"堂姐":["伯父／叔叔","伯母／婶婶"],"堂妹":["伯父／叔叔","伯母／婶婶"],"表兄":["姑妈／姨妈／舅舅","姑父／姨父／舅妈"],"表弟":["姑妈／姨妈／舅舅","姑父／姨父／舅妈"],"表姐":["姑妈／姨妈／舅舅","姑父／姨父／舅妈"],"表妹":["姑妈／姨妈／舅舅","姑父／姨父／舅妈"],"伯公":["曾祖父","曾祖母"],"叔公":["曾祖父","曾祖母"],"姑婆":["曾祖父","曾祖母"],"舅公":["曾外祖父","曾外祖母"],"姨婆":["曾外祖父","曾外祖母"],"公公":["爷爷","奶奶"],"婆婆":["外公","外婆"],"岳父":["爷爷","奶奶"],"岳母":["外公","外婆"],"儿媳":["亲家公","亲家母"],"女婿":["亲家公","亲家母"],"丈夫":["公公","婆婆"],"妻子":["岳父","岳母"],"堂侄":["堂兄／堂弟","堂嫂／堂弟媳"],"表侄":["表兄／表弟","表嫂／表弟媳"],"侄孙":["侄子","侄媳"],"玄孙":["曾孙","曾孙媳"]};
      // 兄弟姐妹称呼：[哥哥, 弟弟, 姐姐, 妹妹]
      const SIB={"爸爸":["伯父（大伯）","叔叔","姑妈","姑姑"],"妈妈":["大舅","小舅","大姨","小姨"],"爷爷":["伯公","叔公","姑婆","姑婆"],"奶奶":["舅公","舅公","姨婆","姨婆"],"外公":["舅公","舅公","姨婆","姨婆"],"外婆":["舅公","舅公","姨婆","姨婆"],"曾祖父":["曾伯公","曾叔公","曾姑婆","曾姑婆"],"曾祖母":["曾伯公","曾叔公","曾姑婆","曾姑婆"],"伯父（大伯）":["伯父","叔叔／爸爸","姑妈","姑姑"],"伯父":["伯父","叔叔／爸爸","姑妈","姑姑"],"叔叔":["伯父／爸爸","叔叔","姑妈","姑姑"],"姑妈":["伯父","叔叔","姑妈","姑姑／妈妈"],"姑姑":["伯父","叔叔","姑妈","姑姑"],"大舅":["大舅","小舅／妈妈","大姨","小姨／妈妈"],"小舅":["大舅／妈妈","小舅","大姨／妈妈","小姨"],"舅舅":["大舅","小舅","大姨","小姨"],"大姨":["大舅","小舅","大姨","小姨／妈妈"],"小姨":["大舅","小舅","大姨／妈妈","小姨"],"姨妈":["大舅","小舅","大姨","小姨"],"哥哥":["哥哥","弟弟","姐姐","妹妹"],"弟弟":["哥哥","弟弟","姐姐","妹妹"],"姐姐":["哥哥","弟弟","姐姐","妹妹"],"妹妹":["哥哥","弟弟","姐姐","妹妹"],"儿子":["儿子","儿子","女儿","女儿"],"女儿":["儿子","儿子","女儿","女儿"],"孙子":["孙子","孙子","孙女","孙女"],"孙女":["孙子","孙子","孙女","孙女"],"外孙":["外孙","外孙","外孙女","外孙女"],"外孙女":["外孙","外孙","外孙女","外孙女"],"侄子":["侄子","侄子","侄女","侄女"],"侄女":["侄子","侄子","侄女","侄女"],"外甥":["外甥","外甥","外甥女","外甥女"],"外甥女":["外甥","外甥","外甥女","外甥女"],"堂兄":["堂兄","堂弟","堂姐","堂妹"],"堂弟":["堂兄","堂弟","堂姐","堂妹"],"堂姐":["堂兄","堂弟","堂姐","堂妹"],"堂妹":["堂兄","堂弟","堂姐","堂妹"],"表兄":["表兄","表弟","表姐","表妹"],"表弟":["表兄","表弟","表姐","表妹"],"表姐":["表兄","表弟","表姐","表妹"],"表妹":["表兄","表弟","表姐","表妹"],"曾孙":["曾孙","曾孙","曾孙女","曾孙女"],"公公":["伯父","叔叔","姑妈","姑姑"],"婆婆":["大舅","小舅","大姨","小姨"],"岳父":["伯父","叔叔","姑妈","姑姑"],"岳母":["大舅","小舅","大姨","小姨"],"丈夫":["大伯哥","小叔子","大姑姐","小姑子"],"妻子":["大舅哥","小舅子","大姨姐","小姨子"],"伯公":["伯公","叔公／爷爷","姑婆","姑婆"],"叔公":["伯公／爷爷","叔公","姑婆","姑婆"],"姑婆":["伯公","叔公","姑婆","姑婆"],"舅公":["舅公","舅公","姨婆","姨婆"],"姨婆":["舅公","舅公","姨婆","姨婆"],"堂侄":["堂侄","堂侄","堂侄女","堂侄女"],"表侄":["表侄","表侄","表侄女","表侄女"],"侄孙":["侄孙","侄孙","侄孙女","侄孙女"]};
      const base=t=>t.replace(/（[^）]*）/g,'');
      const EGO={F:"爸爸",M:"妈妈",OB:"哥哥",YB:"弟弟",OS:"姐姐",YS:"妹妹",S:"儿子",D:"女儿",H:"丈夫",W:"妻子"};
      function step(title,k){
        if(title==='我自己')return EGO[k]||null;
        if(title.includes('／')){const parts=[...new Set(title.split('／').map(x=>step(x,k)).filter(Boolean))];return parts.length?parts.join('／'):null;}
        const t=base(title);
        if(k==='H'||k==='W')return SPOUSE[t]||SPOUSE[title]||null;
        if(k==='S'||k==='D'){const c=CHILD[t];return c?c[k==='S'?0:1]:null;}
        if(k==='F'||k==='M'){const c=PARENT[t];return c?c[k==='F'?0:1]:null;}
        const idx={OB:0,YB:1,OS:2,YS:3}[k];const c=SIB[t];return c?c[idx]:null;
      }
      function resolve(chain){
        let title='我自己',done=0;
        for(const k of chain){const nx=step(title,k);if(!nx)break;title=nx;done++;}
        return {title,done};
      }
      globalThis.__kinResolve=resolve;
      let chain=[];
      const grid=$('kinGrid');
      const render=()=>{
        $('kinChain').textContent='我'+chain.map(k=>' 的 '+NAMES[k]).join('');
        const r=$('kinResult'), n=$('kinNote');
        if(!chain.length){r.textContent='我自己';n.textContent='点下面的关系开始，比如：爸爸 → 哥哥 → 妻子';return;}
        const {title,done}=resolve(chain);
        if(done===chain.length){r.textContent=title;n.textContent='各地叫法略有差异（如外公／姥爷、姑妈／姑姑），以家里长辈习惯为准。带「／」的是年龄或走法不同、称呼随之不同。';}
        else{
          const rest=chain.slice(done).map(k=>NAMES[k]).join('的');
          const gen=chain.reduce((a,k)=>a+((k==='F'||k==='M')?1:(k==='S'||k==='D')?-1:0),0);
          const level=gen>0?'长辈':gen<0?'晚辈':'同辈';
          r.textContent=title+'的'+rest;
          n.textContent='拆解：先算到「'+title+'」，再往下是'+rest+'，这一组合没有固定口语称呼。辈分上是你的'+level+'，见面可随'+title+'的叫法，或按辈分称呼。';
        }
      };
      Object.keys(NAMES).forEach(k=>{
        const b=document.createElement('button');b.type='button';b.className='kin-btn';b.textContent=NAMES[k];
        b.addEventListener('click',()=>{if(chain.length>=6){msg('最多点 6 步关系');return;}chain.push(k);render();});
        grid.appendChild(b);
      });
      click('kinBack',()=>{chain.pop();render();});
      click('kinClear',()=>{chain=[];render();});
      click('kinCopy',async()=>{
        await navigator.clipboard.writeText($('kinChain').textContent+' = '+$('kinResult').textContent);
        msg('称呼已复制');
      });
      document.querySelectorAll('[data-kin-ex]').forEach(a=>a.addEventListener('click',()=>{chain=a.dataset.kinEx.split(',');render();}));
      render();
    }

  };

  if (handlers[tool]) {
    try { handlers[tool](); } catch (e) { msg(e.message || String(e), true); }
  }
})();
