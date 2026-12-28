(() => {
  const $ = id => document.getElementById(id);
  const val = id => $(id) ? $(id).value : '';
  const set = (id, text) => { if ($(id)) $(id).textContent = text; };
  const fmt = n => Number.isFinite(n) ? String(Number(n.toPrecision(12))) : '无法计算';

  // 模式切换：按钮带 data-mode，面板 id 为 panel-<mode>，支持 ?mode=bmi 直达
  const modes = [...document.querySelectorAll('[data-calc-mode]')];
  function show(mode) {
    modes.forEach(b => b.classList.toggle('on', b.dataset.calcMode === mode));
    document.querySelectorAll('.calc-panel').forEach(p => {
      p.style.display = p.id === 'panel-' + mode ? '' : 'none';
    });
    const url = new URL(location.href);
    url.searchParams.set('mode', mode);
    history.replaceState(null, '', url);
  }
  modes.forEach(b => b.addEventListener('click', () => show(b.dataset.calcMode)));
  const initial = new URLSearchParams(location.search).get('mode');
  show(modes.some(b => b.dataset.calcMode === initial) ? initial : 'standard');

  // 标准计算器：安全表达式解析，不用 eval
  function evaluate(expr) {
    const s = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '');
    if (!s || /[^0-9+\-*/().%^]/.test(s)) throw new Error('只支持数字和 + − × ÷ ( ) % ^');
    let i = 0;
    const peek = () => s[i];
    function parseExpr() {
      let v = parseTerm();
      while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = parseTerm(); v = op === '+' ? v + r : v - r; }
      return v;
    }
    function parseTerm() {
      let v = parseFactor();
      while (peek() === '*' || peek() === '/') { const op = s[i++]; const r = parseFactor(); v = op === '*' ? v * r : v / r; }
      return v;
    }
    function parseFactor() {
      let v = parseUnary();
      while (peek() === '^') { i++; v = Math.pow(v, parseUnary()); }
      return v;
    }
    function parseUnary() {
      if (peek() === '-') { i++; return -parseUnary(); }
      if (peek() === '+') { i++; return parseUnary(); }
      let v = parseAtom();
      while (peek() === '%') { i++; v = v / 100; }
      return v;
    }
    function parseAtom() {
      if (peek() === '(') { i++; const v = parseExpr(); if (s[i++] !== ')') throw new Error('括号不匹配'); return v; }
      const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (!m) throw new Error('表达式有误');
      i += m[0].length;
      return Number(m[0]);
    }
    const result = parseExpr();
    if (i !== s.length) throw new Error('表达式有误');
    return result;
  }
  const exprInput = $('calcExpr');
  function calcStandard() {
    try { set('calcStandardOut', fmt(evaluate(exprInput.value))); }
    catch (e) { set('calcStandardOut', e.message); }
  }
  if (exprInput) {
    // 手机上点屏幕按键时不弹系统键盘：触屏设备把表达式框设为只读+无输入法，靠屏幕键盘输入；电脑保留打字
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      exprInput.readOnly = true;
      exprInput.setAttribute('inputmode', 'none');
    }
    exprInput.addEventListener('input', calcStandard);
    exprInput.addEventListener('keydown', e => { if (e.key === 'Enter') calcStandard(); });
    document.querySelectorAll('[data-key]').forEach(b => {
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => {
      const k = b.dataset.key;
      if (k === 'C') exprInput.value = '';
      else if (k === '⌫') exprInput.value = exprInput.value.slice(0, -1);
      else if (k === '=') { calcStandard(); if (!/无法|有误|只支持|不匹配/.test($('calcStandardOut').textContent)) exprInput.value = $('calcStandardOut').textContent; return; }
      else exprInput.value += k;
      calcStandard();
      });
    });
    calcStandard();
  }

  // BMI
  const bmiRun = () => {
    const h = Number(val('calcHeight')) / 100, w = Number(val('calcWeight'));
    if (!h || !w) { set('calcBmiOut', '请输入身高和体重'); return; }
    const bmi = w / (h * h);
    const level = bmi < 18.5 ? '偏瘦' : bmi < 24 ? '正常' : bmi < 28 ? '超重' : '肥胖';
    set('calcBmiOut', 'BMI ' + bmi.toFixed(1) + '（' + level + '）· 健康体重约 ' + (18.5*h*h).toFixed(1) + '–' + (24*h*h).toFixed(1) + ' kg');
  };
  ['calcHeight', 'calcWeight'].forEach(id => $(id) && $(id).addEventListener('input', bmiRun));
  bmiRun();

  // 贷款
  const loanRun = () => {
    const principal = Number(val('calcPrincipal')) * 10000;
    const r = Number(val('calcRate')) / 100 / 12;
    const months = Number(val('calcYears')) * 12;
    if (!principal || !months || r < 0) { set('calcLoanOut', '请检查金额、利率和年限'); return; }
    if (val('calcMethod') === 'equal-payment') {
      const pay = r === 0 ? principal / months : principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1);
      set('calcLoanOut', '每月还款 ' + pay.toFixed(2) + ' 元 · 总利息 ' + (pay * months - principal).toFixed(2) + ' 元 · 还款总额 ' + (pay * months).toFixed(2) + ' 元');
    } else {
      const base = principal / months;
      const first = base + principal * r, last = base + base * r;
      const interest = (principal + base) * r * months / 2;
      set('calcLoanOut', '首月 ' + first.toFixed(2) + ' 元 · 末月 ' + last.toFixed(2) + ' 元 · 每月递减 ' + (base * r).toFixed(2) + ' 元 · 总利息 ' + interest.toFixed(2) + ' 元');
    }
  };
  ['calcPrincipal', 'calcRate', 'calcYears', 'calcMethod'].forEach(id => $(id) && $(id).addEventListener('input', loanRun));
  loanRun();

  // 单位换算
  const units = {
    length: { 毫米: .001, 厘米: .01, 米: 1, 千米: 1000, 英寸: .0254, 英尺: .3048, 英里: 1609.344 },
    weight: { 克: .001, 千克: 1, 吨: 1000, 斤: .5, 磅: .45359237 },
    data: { 字节: 1, KB: 1024, MB: 1024**2, GB: 1024**3, TB: 1024**4 },
    area: { 平方米: 1, 亩: 666.6667, 公顷: 10000, 平方千米: 1e6, 平方英尺: .092903 },
    volume: { 毫升: .001, 升: 1, 立方米: 1000, 加仑: 3.78541 }
  };
  function fillUnits() {
    const cat = val('calcUnitCat');
    const names = cat === 'temp' ? ['摄氏度', '华氏度', '开尔文'] : Object.keys(units[cat]);
    $('calcFromUnit').innerHTML = $('calcToUnit').innerHTML = names.map(n => '<option>' + n + '</option>').join('');
    $('calcToUnit').selectedIndex = Math.min(2, names.length - 1);
    unitRun();
  }
  function unitRun() {
    const n = Number(val('calcAmount'));
    if (!Number.isFinite(n)) { set('calcUnitOut', '请输入数字'); return; }
    let result;
    if (val('calcUnitCat') === 'temp') {
      const c = val('calcFromUnit') === '摄氏度' ? n : val('calcFromUnit') === '华氏度' ? (n - 32) * 5 / 9 : n - 273.15;
      result = val('calcToUnit') === '摄氏度' ? c : val('calcToUnit') === '华氏度' ? c * 9 / 5 + 32 : c + 273.15;
    } else {
      const items = units[val('calcUnitCat')];
      result = n * items[val('calcFromUnit')] / items[val('calcToUnit')];
    }
    set('calcUnitOut', n + ' ' + val('calcFromUnit') + ' = ' + fmt(result) + ' ' + val('calcToUnit'));
  }
  if ($('calcUnitCat')) {
    $('calcUnitCat').addEventListener('change', fillUnits);
    ['calcAmount', 'calcFromUnit', 'calcToUnit'].forEach(id => $(id).addEventListener('input', unitRun));
    fillUnits();
  }

  // 日期
  const today = new Date().toISOString().slice(0, 10);
  ['calcStartDate', 'calcBaseDate'].forEach(id => { if ($(id) && !$(id).value) $(id).value = today; });
  const dateRun = () => {
    const a = new Date(val('calcStartDate')), b = new Date(val('calcEndDate'));
    if (isNaN(a) || isNaN(b)) { set('calcDateOut', '请选择两个日期'); return; }
    const days = Math.round((b - a) / 86400000);
    set('calcDateOut', '相差 ' + Math.abs(days) + ' 天（约 ' + (Math.abs(days) / 7).toFixed(1) + ' 周）' + (days < 0 ? '，结束日期更早' : ''));
  };
  const addRun = () => {
    const d = new Date(val('calcBaseDate'));
    if (isNaN(d)) { set('calcAddOut', '请选择基准日期'); return; }
    d.setDate(d.getDate() + Number(val('calcDays') || 0));
    set('calcAddOut', d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }));
  };
  ['calcStartDate', 'calcEndDate'].forEach(id => $(id) && $(id).addEventListener('input', dateRun));
  ['calcBaseDate', 'calcDays'].forEach(id => $(id) && $(id).addEventListener('input', addRun));
  dateRun(); addRun();

  // 随机与抽签
  if ($('calcRandomBtn')) $('calcRandomBtn').addEventListener('click', () => {
    const min = Math.ceil(Number(val('calcMin'))), max = Math.floor(Number(val('calcMax')));
    const count = Math.min(100, Math.max(1, Number(val('calcCount') || 1)));
    if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) { set('calcRandomOut', '请检查最小值和最大值'); return; }
    if ($('calcUnique').checked && count > max - min + 1) { set('calcRandomOut', '不重复时，数量不能超过范围大小'); return; }
    const result = [];
    while (result.length < count) {
      const n = min + Math.floor(Math.random() * (max - min + 1));
      if (!$('calcUnique').checked || !result.includes(n)) result.push(n);
    }
    set('calcRandomOut', result.join('、'));
  });
  if ($('calcPickBtn')) $('calcPickBtn').addEventListener('click', () => {
    const names = val('calcNames').split(/\n/).map(x => x.trim()).filter(Boolean);
    set('calcRandomOut', names.length ? '🎉 抽中：' + names[Math.floor(Math.random() * names.length)] : '请先输入名单，每行一个');
  });

  // 颜色
  function colorRun() {
    let hex = val('calcHex').trim().replace('#', '');
    if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.split('').map(c => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(hex)) { set('calcColorOut', '请输入 3 位或 6 位 HEX 颜色'); return; }
    const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min; s = l > .5 ? d / (2 - max - min) : d / (max + min);
      const R = r / 255, G = g / 255, B = b / 255;
      h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4; h *= 60;
    }
    $('calcPicker').value = '#' + hex.toLowerCase();
    $('calcSwatch').style.background = '#' + hex;
    set('calcColorOut', 'HEX #' + hex.toUpperCase() + ' · RGB rgb(' + r + ', ' + g + ', ' + b + ') · HSL hsl(' + Math.round(h) + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%)');
  }
  if ($('calcPicker')) {
    $('calcPicker').addEventListener('input', () => { $('calcHex').value = val('calcPicker'); colorRun(); });
    $('calcHex').addEventListener('input', colorRun);
    colorRun();
  }
  if ($('calcPaletteBtn')) {
    const gen = () => {
      const base = Math.floor(Math.random() * 360);
      const colors = [0, 32, 150, 180, 210].map((offset, i) => 'hsl(' + ((base + offset) % 360) + ' ' + (68 - i * 4) + '% ' + (48 + (i % 3) * 9) + '%)');
      $('calcSwatches').innerHTML = colors.map(c => '<div class="swatch" data-color="' + c + '" style="background:' + c + '">' + c + '<small>点击复制</small></div>').join('');
      document.querySelectorAll('#calcSwatches .swatch').forEach(el => el.addEventListener('click', async () => {
        await navigator.clipboard.writeText(el.dataset.color);
        if (window.ytToast) ytToast('已复制 ' + el.dataset.color);
      }));
    };
    $('calcPaletteBtn').addEventListener('click', gen);
    gen();
  }
})();
