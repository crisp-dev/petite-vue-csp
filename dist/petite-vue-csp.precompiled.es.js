var __defProp = Object.defineProperty;
var __defProps = Object.defineProperties;
var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {}))
    if (__hasOwnProp.call(b, prop))
      __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
var __publicField = (obj, key, value) => {
  __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  return value;
};
let queued = false;
const queue = [];
const p = Promise.resolve();
const nextTick = (fn) => p.then(fn);
const queueJob = (job) => {
  if (!queue.includes(job))
    queue.push(job);
  if (!queued) {
    queued = true;
    nextTick(flushJobs);
  }
};
const flushJobs = () => {
  for (const job of queue) {
    job();
  }
  queue.length = 0;
  queued = false;
};
setInterval(() => {
  flushJobs();
}, 1e3);
/**
* @vue/shared v3.5.17
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
const isArray = Array.isArray;
const isString = (val) => typeof val === "string";
const isObject = (val) => val !== null && typeof val === "object";
const cacheStringFunction = (fn) => {
  const cache = /* @__PURE__ */ Object.create(null);
  return (str) => {
    const hit = cache[str];
    return hit || (cache[str] = fn(str));
  };
};
const camelizeRE = /-(\w)/g;
const camelize = cacheStringFunction((str) => {
  return str.replace(camelizeRE, (_, c) => c ? c.toUpperCase() : "");
});
const hyphenateRE = /\B([A-Z])/g;
const hyphenate = cacheStringFunction((str) => str.replace(hyphenateRE, "-$1").toLowerCase());
function normalizeStyle(value) {
  if (isArray(value)) {
    const res = {};
    for (let i = 0; i < value.length; i++) {
      const item = value[i];
      const normalized = isString(item) ? parseStringStyle(item) : normalizeStyle(item);
      if (normalized) {
        for (const key in normalized) {
          res[key] = normalized[key];
        }
      }
    }
    return res;
  } else if (isString(value) || isObject(value)) {
    return value;
  }
}
const listDelimiterRE = /;(?![^(]*\))/g;
const propertyDelimiterRE = /:([^]+)/;
const styleCommentRE = /\/\*[^]*?\*\//g;
function parseStringStyle(cssText) {
  const ret = {};
  cssText.replace(styleCommentRE, "").split(listDelimiterRE).forEach((item) => {
    if (item) {
      const tmp = item.split(propertyDelimiterRE);
      tmp.length > 1 && (ret[tmp[0].trim()] = tmp[1].trim());
    }
  });
  return ret;
}
function normalizeClass(value) {
  let res = "";
  if (isString(value)) {
    res = value;
  } else if (isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const normalized = normalizeClass(value[i]);
      if (normalized) {
        res += normalized + " ";
      }
    }
  } else if (isObject(value)) {
    for (const name in value) {
      if (value[name]) {
        res += name + " ";
      }
    }
  }
  return res.trim();
}
const forceAttrRE = /^(spellcheck|draggable|form|list|type)$/;
const bind = ({
  el,
  get,
  effect: effect2,
  arg,
  modifiers
}) => {
  let prevValue;
  if (arg === "class") {
    el._class = el.className;
  }
  effect2(() => {
    let value = get();
    if (arg) {
      if (modifiers == null ? void 0 : modifiers.camel) {
        arg = camelize(arg);
      }
      setProp(el, arg, value, prevValue);
    } else {
      for (const key in value) {
        setProp(el, key, value[key], prevValue && prevValue[key]);
      }
      for (const key in prevValue) {
        if (!value || !(key in value)) {
          setProp(el, key, null);
        }
      }
    }
    prevValue = value;
  });
};
const setProp = (el, key, value, prevValue) => {
  if (key === "class") {
    el.setAttribute("class", normalizeClass(el._class ? [el._class, value] : value) || "");
  } else if (key === "style") {
    value = normalizeStyle(value);
    const { style } = el;
    if (!value) {
      el.removeAttribute("style");
    } else if (isString(value)) {
      if (value !== prevValue)
        style.cssText = value;
    } else {
      for (const key2 in value) {
        setStyle(style, key2, value[key2]);
      }
      if (prevValue && !isString(prevValue)) {
        for (const key2 in prevValue) {
          if (value[key2] == null) {
            setStyle(style, key2, "");
          }
        }
      }
    }
  } else if (!(el instanceof SVGElement) && key in el && !forceAttrRE.test(key)) {
    el[key] = value;
    if (key === "value") {
      el._value = value;
    }
  } else {
    if (key === "true-value") {
      el._trueValue = value;
    } else if (key === "false-value") {
      el._falseValue = value;
    } else if (value != null) {
      el.setAttribute(key, value);
    } else {
      el.removeAttribute(key);
    }
  }
};
const importantRE = /\s*!important$/;
const setStyle = (style, name, val) => {
  if (isArray(val)) {
    val.forEach((v) => setStyle(style, name, v));
  } else {
    if (name.startsWith("--")) {
      style.setProperty(name, val);
    } else {
      if (importantRE.test(val)) {
        style.setProperty(hyphenate(name), val.replace(importantRE, ""), "important");
      } else {
        style[name] = val;
      }
    }
  }
};
const checkAttr = (el, name) => {
  const val = el.getAttribute(name);
  if (val != null)
    el.removeAttribute(name);
  return val;
};
const listen = (el, event, handler, options) => {
  el.addEventListener(event, handler, options);
};
const simplePathRE = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*|\['[^']*?']|\["[^"]*?"]|\[\d+]|\[[A-Za-z_$][\w$]*])*$/;
const systemModifiers = ["ctrl", "shift", "alt", "meta"];
const modifierGuards = {
  stop: (e) => e.stopPropagation(),
  prevent: (e) => e.preventDefault(),
  self: (e) => e.target !== e.currentTarget,
  ctrl: (e) => !e.ctrlKey,
  shift: (e) => !e.shiftKey,
  alt: (e) => !e.altKey,
  meta: (e) => !e.metaKey,
  left: (e) => "button" in e && e.button !== 0,
  middle: (e) => "button" in e && e.button !== 1,
  right: (e) => "button" in e && e.button !== 2,
  exact: (e, modifiers) => systemModifiers.some((m) => e[`${m}Key`] && !modifiers[m])
};
const on = ({ el, get, exp, arg, ctx, modifiers }) => {
  if (!arg) {
    return;
  }
  var handler = (e) => {
    if (simplePathRE.test(exp)) {
      get(`${exp}`)(e);
    } else {
      ctx.scope.$event = e;
      get(`${exp}`);
      delete ctx.scope.$event;
    }
  };
  if (arg === "vue:mounted") {
    nextTick(handler);
    return;
  } else if (arg === "vue:unmounted") {
    return () => handler();
  }
  if (modifiers) {
    if (arg === "click") {
      if (modifiers.right)
        arg = "contextmenu";
      if (modifiers.middle)
        arg = "mouseup";
    }
    const raw = handler;
    handler = (e) => {
      if ("key" in e && !(hyphenate(e.key) in modifiers)) {
        return;
      }
      for (const key in modifiers) {
        const guard = modifierGuards[key];
        if (guard && guard(e, modifiers)) {
          return;
        }
      }
      return raw(e);
    };
  }
  listen(el, arg, handler, modifiers);
};
const show = ({ el, get, effect: effect2 }) => {
  const initialDisplay = el.style.display;
  effect2(() => {
    el.style.display = get() ? initialDisplay : "none";
  });
};
const text = ({ el, get, effect: effect2 }) => {
  effect2(() => {
    el.textContent = toDisplayString(get());
  });
};
const toDisplayString = (value) => value == null ? "" : isObject(value) ? JSON.stringify(value, null, 2) : String(value);
const html = ({ el, get, effect: effect2 }) => {
  effect2(() => {
    el.innerHTML = get();
  });
};
const effect = ({ el, ctx, exp, effect: effect2 }) => {
  nextTick(() => effect2(() => ctx.evaluate(ctx.scope, exp, el)));
};
const builtInDirectives = {
  bind,
  on,
  show,
  text,
  html,
  effect
};
const _if = (el, exp, ctx) => {
  const parent = el.parentElement;
  const anchor = new Comment("v-if");
  parent.insertBefore(anchor, el);
  const branches = [
    {
      exp,
      el
    }
  ];
  let elseEl;
  let elseExp;
  while (elseEl = el.nextElementSibling) {
    elseExp = null;
    if (checkAttr(elseEl, "v-else") === "" || (elseExp = checkAttr(elseEl, "v-else-if"))) {
      parent.removeChild(elseEl);
      branches.push({ exp: elseExp, el: elseEl });
    } else {
      break;
    }
  }
  const nextNode = el.nextSibling;
  parent.removeChild(el);
  let block;
  let activeBranchIndex = -1;
  const removeActiveBlock = () => {
    if (block) {
      parent.insertBefore(anchor, block.el);
      block.remove();
      block = void 0;
    }
  };
  ctx.effect(() => {
    for (let i = 0; i < branches.length; i++) {
      const { exp: exp2, el: el2 } = branches[i];
      if (!exp2 || ctx.evaluate(ctx.scope, exp2, el2)) {
        if (i !== activeBranchIndex) {
          removeActiveBlock();
          block = new Block(el2, ctx);
          block.insert(parent, anchor);
          parent.removeChild(anchor);
          activeBranchIndex = i;
        }
        return;
      }
    }
    activeBranchIndex = -1;
    removeActiveBlock();
  });
  return nextNode;
};
const forAliasRE = /([\s\S]*?)\s+(?:in|of)\s+([\s\S]*)/;
const forIteratorRE = /,([^,\}\]]*)(?:,([^,\}\]]*))?$/;
const stripParensRE = /^\(|\)$/g;
const destructureRE = /^[{[]\s*((?:[\w_$]+\s*,?\s*)+)[\]}]$/;
const _for = (el, exp, ctx) => {
  const inMatch = exp.match(forAliasRE);
  if (!inMatch) {
    return;
  }
  const nextNode = el.nextSibling;
  const parent = el.parentElement;
  const anchor = new Text("");
  parent.insertBefore(anchor, el);
  parent.removeChild(el);
  const sourceExp = inMatch[2].trim();
  let valueExp = inMatch[1].trim().replace(stripParensRE, "").trim();
  let destructureBindings;
  let isArrayDestructure = false;
  let indexExp;
  let objIndexExp;
  let keyAttr = "key";
  let keyExp = el.getAttribute(keyAttr) || el.getAttribute(keyAttr = ":key") || el.getAttribute(keyAttr = "v-bind:key");
  if (keyExp) {
    el.removeAttribute(keyAttr);
    if (keyAttr === "key")
      keyExp = JSON.stringify(keyExp);
  }
  let match;
  if (match = valueExp.match(forIteratorRE)) {
    valueExp = valueExp.replace(forIteratorRE, "").trim();
    indexExp = match[1].trim();
    if (match[2]) {
      objIndexExp = match[2].trim();
    }
  }
  if (match = valueExp.match(destructureRE)) {
    destructureBindings = match[1].split(",").map((s) => s.trim());
    isArrayDestructure = valueExp[0] === "[";
  }
  let mounted = false;
  let blocks;
  let childCtxs;
  let keyToIndexMap;
  const createChildContexts = (source) => {
    const map = /* @__PURE__ */ new Map();
    const ctxs = [];
    if (isArray(source)) {
      for (let i = 0; i < source.length; i++) {
        ctxs.push(createChildContext(map, source[i], i));
      }
    } else if (typeof source === "number") {
      for (let i = 0; i < source; i++) {
        ctxs.push(createChildContext(map, i + 1, i));
      }
    } else if (isObject(source)) {
      let i = 0;
      for (const key in source) {
        ctxs.push(createChildContext(map, source[key], i++, key));
      }
    }
    return [ctxs, map];
  };
  const createChildContext = (map, value, index, objKey) => {
    const data = {};
    if (destructureBindings) {
      destructureBindings.forEach((b, i) => data[b] = value[isArrayDestructure ? i : b]);
    } else {
      data[valueExp] = value;
    }
    if (objKey) {
      indexExp && (data[indexExp] = objKey);
      objIndexExp && (data[objIndexExp] = index);
    } else {
      indexExp && (data[indexExp] = index);
    }
    const childCtx = createScopedContext(ctx, data);
    const key = keyExp ? childCtx.evaluate(childCtx.scope, keyExp, el) : index;
    map.set(key, index);
    childCtx.key = key;
    return childCtx;
  };
  const mountBlock = (ctx2, ref2) => {
    const block = new Block(el, ctx2);
    block.key = ctx2.key;
    block.insert(parent, ref2);
    return block;
  };
  ctx.effect(() => {
    const source = ctx.evaluate(ctx.scope, sourceExp, el);
    const prevKeyToIndexMap = keyToIndexMap;
    [childCtxs, keyToIndexMap] = createChildContexts(source);
    if (!mounted) {
      blocks = childCtxs.map((s) => mountBlock(s, anchor));
      mounted = true;
    } else {
      for (let i2 = 0; i2 < blocks.length; i2++) {
        if (!keyToIndexMap.has(blocks[i2].key)) {
          blocks[i2].remove();
        }
      }
      const nextBlocks = [];
      let i = childCtxs.length;
      let nextBlock;
      let prevMovedBlock;
      while (i--) {
        const childCtx = childCtxs[i];
        const oldIndex = prevKeyToIndexMap.get(childCtx.key);
        let block;
        if (oldIndex == null) {
          block = mountBlock(childCtx, nextBlock ? nextBlock.el : anchor);
        } else {
          block = blocks[oldIndex];
          Object.assign(block.ctx.scope, childCtx.scope);
          if (oldIndex !== i) {
            if (blocks[oldIndex + 1] !== nextBlock || prevMovedBlock === nextBlock) {
              prevMovedBlock = block;
              block.insert(parent, nextBlock ? nextBlock.el : anchor);
            }
          }
        }
        nextBlocks.unshift(nextBlock = block);
      }
      blocks = nextBlocks;
    }
  });
  return nextNode;
};
const ref = ({
  el,
  ctx: {
    scope: { $refs }
  },
  get,
  effect: effect2
}) => {
  let prevRef;
  effect2(() => {
    const ref2 = get();
    $refs[ref2] = el;
    if (prevRef && ref2 !== prevRef) {
      delete $refs[prevRef];
    }
    prevRef = ref2;
  });
  return () => {
    prevRef && delete $refs[prevRef];
  };
};
const dirRE = /^(?:v-|:|@)/;
const modifierRE = /\.([\w-]+)/g;
let inOnce = false;
const walk = (node, ctx) => {
  const type = node.nodeType;
  if (type === 1) {
    const el = node;
    if (el.hasAttribute("v-pre")) {
      return;
    }
    checkAttr(el, "v-cloak");
    let exp;
    if (exp = checkAttr(el, "v-if")) {
      return _if(el, exp, ctx);
    }
    if (exp = checkAttr(el, "v-for")) {
      return _for(el, exp, ctx);
    }
    if ((exp = checkAttr(el, "v-scope")) || exp === "") {
      const scope = exp ? ctx.evaluate(ctx.scope, exp, el) : {};
      ctx = createScopedContext(ctx, scope);
      if (scope.$template) {
        resolveTemplate(el, scope.$template);
      }
    }
    const hasVOnce = checkAttr(el, "v-once") != null;
    if (hasVOnce) {
      inOnce = true;
    }
    if (exp = checkAttr(el, "ref")) {
      applyDirective(el, ref, `"${exp}"`, ctx);
    }
    walkChildren(el, ctx);
    const deferred = [];
    for (const { name, value } of [...el.attributes]) {
      if (dirRE.test(name) && name !== "v-cloak") {
        if (name === "v-model") {
          deferred.unshift([name, value]);
        } else if (name[0] === "@" || /^v-on\b/.test(name)) {
          deferred.push([name, value]);
        } else {
          processDirective(el, name, value, ctx);
        }
      }
    }
    for (const [name, value] of deferred) {
      processDirective(el, name, value, ctx);
    }
    if (hasVOnce) {
      inOnce = false;
    }
  } else if (type === 3) {
    const data = node.data;
    if (data.includes(ctx.delimiters[0])) {
      let segments = [];
      let lastIndex = 0;
      let match;
      while (match = ctx.delimitersRE.exec(data)) {
        const leading = data.slice(lastIndex, match.index);
        if (leading)
          segments.push(JSON.stringify(leading));
        segments.push(`$s(${match[1]})`);
        lastIndex = match.index + match[0].length;
      }
      if (lastIndex < data.length) {
        segments.push(JSON.stringify(data.slice(lastIndex)));
      }
      applyDirective(node, text, segments.join("+"), ctx);
    }
  } else if (type === 11) {
    walkChildren(node, ctx);
  }
};
const walkChildren = (node, ctx) => {
  let child = node.firstChild;
  while (child) {
    child = walk(child, ctx) || child.nextSibling;
  }
};
const processDirective = (el, raw, exp, ctx) => {
  let dir;
  let arg;
  let modifiers;
  let directive = raw.replace(modifierRE, (_, m) => {
    (modifiers || (modifiers = {}))[m] = true;
    return "";
  });
  if (directive[0] === ":") {
    dir = bind;
    arg = directive.slice(1);
  } else if (directive[0] === "@") {
    dir = on;
    arg = directive.slice(1);
  } else {
    const argIndex = directive.indexOf(":");
    const dirName = argIndex > 0 ? directive.slice(2, argIndex) : directive.slice(2);
    dir = builtInDirectives[dirName] || ctx.dirs[dirName];
    arg = argIndex > 0 ? directive.slice(argIndex + 1) : void 0;
  }
  if (dir) {
    if (dir === bind && arg === "ref")
      dir = ref;
    applyDirective(el, dir, exp, ctx, arg, modifiers);
    el.removeAttribute(raw);
  }
};
const applyDirective = (el, dir, exp, ctx, arg, modifiers) => {
  const get = (e = exp) => ctx.evaluate(ctx.scope, e, el);
  const cleanup = dir({
    el,
    get,
    effect: ctx.effect,
    ctx,
    exp,
    arg,
    modifiers
  });
  if (cleanup) {
    ctx.cleanups.push(cleanup);
  }
};
const resolveTemplate = (el, template) => {
  if (template[0] === "#") {
    const templateEl = document.querySelector(template);
    el.appendChild(templateEl.content.cloneNode(true));
    return;
  }
  el.innerHTML = template;
};
const createContext = (imports, evaluate2, parent) => {
  const ctx = __spreadProps(__spreadValues({
    delimiters: ["{{", "}}"],
    delimitersRE: /\{\{([^]+?)\}\}/g
  }, parent), {
    scope: parent ? parent.scope : imports.reactive({}),
    dirs: parent ? parent.dirs : {},
    effects: [],
    blocks: [],
    cleanups: [],
    effect: (fn) => {
      if (inOnce) {
        queueJob(fn);
        return fn;
      }
      const e = imports.effect(fn, {
        scheduler: () => queueJob(e)
      });
      ctx.effects.push(e);
      return e;
    },
    remove: imports.remove,
    stop: imports.stop,
    reactive: imports.reactive,
    evaluate: evaluate2
  });
  return ctx;
};
const createScopedContext = (ctx, data = {}) => {
  const parentScope = ctx.scope;
  const mergedScope = Object.create(parentScope);
  Object.defineProperties(mergedScope, Object.getOwnPropertyDescriptors(data));
  mergedScope.$refs = Object.create(parentScope.$refs);
  const reactiveProxy = ctx.reactive(new Proxy(mergedScope, {
    set(target, key, val, receiver) {
      if (receiver === reactiveProxy && !Object.prototype.hasOwnProperty.call(target, key)) {
        return Reflect.set(parentScope, key, val);
      }
      return Reflect.set(target, key, val, receiver);
    }
  }));
  bindContextMethods(reactiveProxy);
  return __spreadProps(__spreadValues({}, ctx), {
    scope: reactiveProxy,
    remove: ctx.remove,
    stop: ctx.stop,
    reactive: ctx.reactive
  });
};
const bindContextMethods = (scope) => {
  for (const key of Object.keys(scope)) {
    if (typeof scope[key] === "function") {
      scope[key] = scope[key].bind(scope);
    }
  }
};
class Block {
  constructor(template, parentCtx, isRoot = false) {
    __publicField(this, "template");
    __publicField(this, "ctx");
    __publicField(this, "key");
    __publicField(this, "parentCtx");
    __publicField(this, "isFragment");
    __publicField(this, "start");
    __publicField(this, "end");
    this.isFragment = template instanceof HTMLTemplateElement;
    if (isRoot) {
      this.template = template;
    } else if (this.isFragment) {
      this.template = template.content.cloneNode(true);
    } else {
      this.template = template.cloneNode(true);
    }
    if (isRoot) {
      this.ctx = parentCtx;
    } else {
      this.parentCtx = parentCtx;
      parentCtx.blocks.push(this);
      this.ctx = createContext({
        reactive: parentCtx.reactive,
        effect: parentCtx.effect,
        remove: parentCtx.remove,
        stop: parentCtx.stop
      }, parentCtx.evaluate, parentCtx);
    }
    walk(this.template, this.ctx);
  }
  get el() {
    return this.start || this.template;
  }
  insert(parent, anchor = null) {
    if (this.isFragment) {
      if (this.start) {
        let node = this.start;
        let next;
        while (node) {
          next = node.nextSibling;
          parent.insertBefore(node, anchor);
          if (node === this.end)
            break;
          node = next;
        }
      } else {
        this.start = new Text("");
        this.end = new Text("");
        parent.insertBefore(this.end, anchor);
        parent.insertBefore(this.start, this.end);
        parent.insertBefore(this.template, this.end);
      }
    } else {
      parent.insertBefore(this.template, anchor);
    }
  }
  remove() {
    if (this.parentCtx) {
      this.parentCtx.remove(this.parentCtx.blocks, this);
    }
    if (this.start) {
      const parent = this.start.parentNode;
      let node = this.start;
      let next;
      while (node) {
        next = node.nextSibling;
        parent.removeChild(node);
        if (node === this.end)
          break;
        node = next;
      }
    } else {
      this.template.parentNode.removeChild(this.template);
    }
    this.teardown();
  }
  teardown() {
    this.ctx.blocks.forEach((child) => {
      child.teardown();
    });
    this.ctx.effects.forEach(this.ctx.stop);
    this.ctx.cleanups.forEach((fn) => fn());
  }
}
const escapeRegex = (str) => str.replace(/[-.*+?^${}()|[\]\/\\]/g, "\\$&");
const createAppWithEvaluator = (evaluate2) => (imports, initialData) => {
  const ctx = createContext(imports, evaluate2);
  if (initialData) {
    ctx.scope = imports.reactive(initialData);
    bindContextMethods(ctx.scope);
    if (initialData.$delimiters) {
      const [open, close] = ctx.delimiters = initialData.$delimiters;
      ctx.delimitersRE = new RegExp(escapeRegex(open) + "([^]+?)" + escapeRegex(close), "g");
    }
  }
  ctx.scope.$s = toDisplayString;
  ctx.scope.$nextTick = nextTick;
  ctx.scope.$refs = /* @__PURE__ */ Object.create(null);
  let rootBlocks;
  return {
    directive(name, def) {
      if (def) {
        ctx.dirs[name] = def;
        return this;
      } else {
        return ctx.dirs[name];
      }
    },
    mount(el) {
      if (typeof el === "string") {
        el = document.querySelector(el);
        if (!el) {
          return;
        }
      }
      el = el || document.documentElement;
      let roots;
      if (el.hasAttribute("v-scope")) {
        roots = [el];
      } else {
        roots = [...el.querySelectorAll(`[v-scope]`)].filter((root) => !root.matches(`[v-scope] [v-scope]`));
      }
      if (!roots.length) {
        roots = [el];
      }
      rootBlocks = roots.map((el2) => new Block(el2, ctx, true));
      return this;
    },
    unmount() {
      rootBlocks.forEach((block) => block.teardown());
    }
  };
};
const expressions = /* @__PURE__ */ Object.create(null);
const registerExpressions = (compiled) => {
  Object.assign(expressions, compiled);
};
const evaluate = (scope, exp) => {
  const expression = expressions[exp];
  if (!expression) {
    throw new Error(`Expression was not precompiled: "${exp}"`);
  }
  return expression(scope);
};
const createApp = createAppWithEvaluator(evaluate);
export { createApp, nextTick, registerExpressions };
