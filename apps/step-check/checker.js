// Step Check: the arithmetic layer. No DOM, no network, no eval.
// Loaded by index.html as a plain script, and required directly by test.js in Node.

// ---------- a small arithmetic parser (no eval) ----------
function tokenize(src) {
  var out = [], i = 0;
  var s = String(src).replace(/,/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  while (i < s.length) {
    var c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      var j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      if (s[j] === "e" && /[0-9+\-]/.test(s[j + 1] || "")) {
        j++;
        if (/[+\-]/.test(s[j])) j++;
        while (j < s.length && /[0-9]/.test(s[j])) j++;
      }
      out.push({ t: "num", v: parseFloat(s.slice(i, j)) });
      i = j;
      continue;
    }
    if ("+-*/^()".indexOf(c) >= 0) { out.push({ t: c }); i++; continue; }
    // anything else (units, variables, words) ends the numeric expression
    out.push({ t: "x" });
    i++;
  }
  return out;
}

// Recursive descent over the numeric tokens, stopping at the first non-numeric one.
function parseExpr(tokens) {
  var pos = 0;
  function peek() { return tokens[pos] && tokens[pos].t; }
  function eat(t) { if (peek() === t) { pos++; return true; } return false; }

  function primary() {
    if (eat("(")) {
      var v = expr();
      eat(")");
      return v;
    }
    if (eat("-")) return -primary();
    if (eat("+")) return primary();
    if (peek() === "num") { var n = tokens[pos].v; pos++; return n; }
    throw new Error("unexpected");
  }
  function power() {
    var base = primary();
    if (eat("^")) return Math.pow(base, power());
    return base;
  }
  function term() {
    var v = power();
    for (;;) {
      if (eat("*")) v = v * power();
      else if (eat("/")) v = v / power();
      else return v;
    }
  }
  function expr() {
    var v = term();
    for (;;) {
      if (eat("+")) v = v + term();
      else if (eat("-")) v = v - term();
      else return v;
    }
  }
  var value = expr();
  return { value: value, consumed: pos };
}

function evalNumeric(src) {
  try {
    var r = parseExpr(tokenize(src));
    if (!isFinite(r.value)) return null;
    return r.value;
  } catch (e) {
    return null;
  }
}

// A line is one of three shapes:
//   name = <expression>     -> compute it and carry the value for that name
//   name = <number>         -> compare with the value carried for that name
//   <expression> = <number> -> compare the two directly
var SPLIT = /\s*(?:=|≈|->|→)\s*/;
var NAME = /^[A-Za-z][A-Za-z0-9_]*(\s*[_^][A-Za-z0-9]+)?$/;

// A stated value: one number, optionally followed by units. "107564 / 2" is not
// a stated value, it is another computation, so the operators decide.
function isPlainNumber(src) {
  var text = String(src).trim();
  var m = text.match(/^([-+]?[0-9][0-9.,eE+\-]*)\s*(.*)$/);
  if (!m) return null;
  var num = m[1], rest = m[2];
  if (/[0-9]/.test(rest)) return null;            // another number means another computation
  if (/[*+^()]/.test(rest)) return null;          // an operator means another computation
  if (/\//.test(rest) && !/^[A-Za-z%°·]/.test(rest)) return null; // " / 2" is division, "m/s" is a unit
  var v = evalNumeric(num);
  return v === null ? null : v;
}

function checkLine(line, carried) {
  var parts = line.split(SPLIT);
  if (parts.length < 2) return { kind: "skip", reason: "no equals sign, nothing to check" };
  var lhs = parts[0].trim();
  var rhs = parts.slice(1).join("=").trim();
  if (!lhs || !rhs) return { kind: "skip", reason: "half a line" };

  var name = NAME.test(lhs) ? lhs : null;
  var rhsNumber = isPlainNumber(rhs);

  if (name) {
    if (rhsNumber === null) {
      var computed = evalNumeric(rhs);
      if (computed === null) return { kind: "skip", reason: "a symbolic step, with no numbers to check" };
      carried[name] = computed;
      return { kind: "carried", name: name, value: computed };
    }
    if (carried[name] === undefined) {
      return { kind: "skip", reason: "first value for " + name + ", nothing to compare against yet" };
    }
    var diff = Math.abs(carried[name] - rhsNumber);
    var tol = Math.max(0.01, Math.abs(rhsNumber) * 0.005);
    if (diff <= tol) return { kind: "ok", computed: carried[name], stated: rhsNumber };
    return { kind: "bad", computed: carried[name], stated: rhsNumber };
  }

  var leftValue = evalNumeric(lhs);
  var statedValue = isPlainNumber(rhs);
  if (leftValue === null) return { kind: "skip", reason: "the left side has nothing numeric to reduce" };
  if (statedValue === null) return { kind: "skip", reason: "the right side is not a number" };
  var d2 = Math.abs(leftValue - statedValue);
  var t2 = Math.max(0.01, Math.abs(statedValue) * 0.005);
  if (d2 <= t2) return { kind: "ok", computed: leftValue, stated: statedValue };
  return { kind: "bad", computed: leftValue, stated: statedValue };
}

function fmt(n) {
  if (n === null || n === undefined) return "?";
  var a = Math.abs(n);
  if (a >= 1000) return Math.round(n).toLocaleString();
  if (a >= 1) return (Math.round(n * 1000) / 1000).toString();
  return n.toPrecision(3).replace(/0+$/, "").replace(/\.$/, "");
}

// Node (test.js); in the browser these stay plain globals for the page script.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { tokenize, parseExpr, evalNumeric, isPlainNumber, checkLine, fmt };
}
