/*! Trigger Analyzer layout worker. Bundles graphology and graphology-layout-forceatlas2 (MIT, (c) Guillaume Plique). Source: tools/layout-worker-src.js */
(() => {
  var It = Object.create;
  var Ye = Object.defineProperty;
  var Rt = Object.getOwnPropertyDescriptor;
  var jt = Object.getOwnPropertyNames;
  var Tt = Object.getPrototypeOf,
    zt = Object.prototype.hasOwnProperty;
  var Ae = (i, t) => () => {
    try {
      return (t || i((t = { exports: {} }).exports, t), t.exports);
    } catch (e) {
      throw ((t = 0), e);
    }
  };
  var Pt = (i, t, e, n) => {
    if ((t && typeof t == "object") || typeof t == "function")
      for (let s of jt(t))
        !zt.call(i, s) &&
          s !== e &&
          Ye(i, s, {
            get: () => t[s],
            enumerable: !(n = Rt(t, s)) || n.enumerable,
          });
    return i;
  };
  var Le = (i, t, e) => (
    (e = i != null ? It(Tt(i)) : {}),
    Pt(
      t || !i || !i.__esModule
        ? Ye(e, "default", { value: i, enumerable: !0 })
        : e,
      i,
    )
  );
  var ot = Ae((ui, Ke) => {
    "use strict";
    var fe = typeof Reflect == "object" ? Reflect : null,
      Ze =
        fe && typeof fe.apply == "function"
          ? fe.apply
          : function (t, e, n) {
              return Function.prototype.apply.call(t, e, n);
            },
      Se;
    fe && typeof fe.ownKeys == "function"
      ? (Se = fe.ownKeys)
      : Object.getOwnPropertySymbols
        ? (Se = function (t) {
            return Object.getOwnPropertyNames(t).concat(
              Object.getOwnPropertySymbols(t),
            );
          })
        : (Se = function (t) {
            return Object.getOwnPropertyNames(t);
          });
    function Wt(i) {
      console && console.warn && console.warn(i);
    }
    var Qe =
      Number.isNaN ||
      function (t) {
        return t !== t;
      };
    function O() {
      O.init.call(this);
    }
    Ke.exports = O;
    Ke.exports.once = Ht;
    O.EventEmitter = O;
    O.prototype._events = void 0;
    O.prototype._eventsCount = 0;
    O.prototype._maxListeners = void 0;
    var Je = 10;
    function Oe(i) {
      if (typeof i != "function")
        throw new TypeError(
          'The "listener" argument must be of type Function. Received type ' +
            typeof i,
        );
    }
    Object.defineProperty(O, "defaultMaxListeners", {
      enumerable: !0,
      get: function () {
        return Je;
      },
      set: function (i) {
        if (typeof i != "number" || i < 0 || Qe(i))
          throw new RangeError(
            'The value of "defaultMaxListeners" is out of range. It must be a non-negative number. Received ' +
              i +
              ".",
          );
        Je = i;
      },
    });
    O.init = function () {
      ((this._events === void 0 ||
        this._events === Object.getPrototypeOf(this)._events) &&
        ((this._events = Object.create(null)), (this._eventsCount = 0)),
        (this._maxListeners = this._maxListeners || void 0));
    };
    O.prototype.setMaxListeners = function (t) {
      if (typeof t != "number" || t < 0 || Qe(t))
        throw new RangeError(
          'The value of "n" is out of range. It must be a non-negative number. Received ' +
            t +
            ".",
        );
      return ((this._maxListeners = t), this);
    };
    function Xe(i) {
      return i._maxListeners === void 0
        ? O.defaultMaxListeners
        : i._maxListeners;
    }
    O.prototype.getMaxListeners = function () {
      return Xe(this);
    };
    O.prototype.emit = function (t) {
      for (var e = [], n = 1; n < arguments.length; n++) e.push(arguments[n]);
      var s = t === "error",
        o = this._events;
      if (o !== void 0) s = s && o.error === void 0;
      else if (!s) return !1;
      if (s) {
        var r;
        if ((e.length > 0 && (r = e[0]), r instanceof Error)) throw r;
        var a = new Error(
          "Unhandled error." + (r ? " (" + r.message + ")" : ""),
        );
        throw ((a.context = r), a);
      }
      var u = o[t];
      if (u === void 0) return !1;
      if (typeof u == "function") Ze(u, this, e);
      else
        for (var h = u.length, f = it(u, h), n = 0; n < h; ++n)
          Ze(f[n], this, e);
      return !0;
    };
    function Me(i, t, e, n) {
      var s, o, r;
      if (
        (Oe(e),
        (o = i._events),
        o === void 0
          ? ((o = i._events = Object.create(null)), (i._eventsCount = 0))
          : (o.newListener !== void 0 &&
              (i.emit("newListener", t, e.listener ? e.listener : e),
              (o = i._events)),
            (r = o[t])),
        r === void 0)
      )
        ((r = o[t] = e), ++i._eventsCount);
      else if (
        (typeof r == "function"
          ? (r = o[t] = n ? [e, r] : [r, e])
          : n
            ? r.unshift(e)
            : r.push(e),
        (s = Xe(i)),
        s > 0 && r.length > s && !r.warned)
      ) {
        r.warned = !0;
        var a = new Error(
          "Possible EventEmitter memory leak detected. " +
            r.length +
            " " +
            String(t) +
            " listeners added. Use emitter.setMaxListeners() to increase limit",
        );
        ((a.name = "MaxListenersExceededWarning"),
          (a.emitter = i),
          (a.type = t),
          (a.count = r.length),
          Wt(a));
      }
      return i;
    }
    O.prototype.addListener = function (t, e) {
      return Me(this, t, e, !1);
    };
    O.prototype.on = O.prototype.addListener;
    O.prototype.prependListener = function (t, e) {
      return Me(this, t, e, !0);
    };
    function xt() {
      if (!this.fired)
        return (
          this.target.removeListener(this.type, this.wrapFn),
          (this.fired = !0),
          arguments.length === 0
            ? this.listener.call(this.target)
            : this.listener.apply(this.target, arguments)
        );
    }
    function et(i, t, e) {
      var n = { fired: !1, wrapFn: void 0, target: i, type: t, listener: e },
        s = xt.bind(n);
      return ((s.listener = e), (n.wrapFn = s), s);
    }
    O.prototype.once = function (t, e) {
      return (Oe(e), this.on(t, et(this, t, e)), this);
    };
    O.prototype.prependOnceListener = function (t, e) {
      return (Oe(e), this.prependListener(t, et(this, t, e)), this);
    };
    O.prototype.removeListener = function (t, e) {
      var n, s, o, r, a;
      if ((Oe(e), (s = this._events), s === void 0)) return this;
      if (((n = s[t]), n === void 0)) return this;
      if (n === e || n.listener === e)
        --this._eventsCount === 0
          ? (this._events = Object.create(null))
          : (delete s[t],
            s.removeListener &&
              this.emit("removeListener", t, n.listener || e));
      else if (typeof n != "function") {
        for (o = -1, r = n.length - 1; r >= 0; r--)
          if (n[r] === e || n[r].listener === e) {
            ((a = n[r].listener), (o = r));
            break;
          }
        if (o < 0) return this;
        (o === 0 ? n.shift() : Kt(n, o),
          n.length === 1 && (s[t] = n[0]),
          s.removeListener !== void 0 &&
            this.emit("removeListener", t, a || e));
      }
      return this;
    };
    O.prototype.off = O.prototype.removeListener;
    O.prototype.removeAllListeners = function (t) {
      var e, n, s;
      if (((n = this._events), n === void 0)) return this;
      if (n.removeListener === void 0)
        return (
          arguments.length === 0
            ? ((this._events = Object.create(null)), (this._eventsCount = 0))
            : n[t] !== void 0 &&
              (--this._eventsCount === 0
                ? (this._events = Object.create(null))
                : delete n[t]),
          this
        );
      if (arguments.length === 0) {
        var o = Object.keys(n),
          r;
        for (s = 0; s < o.length; ++s)
          ((r = o[s]), r !== "removeListener" && this.removeAllListeners(r));
        return (
          this.removeAllListeners("removeListener"),
          (this._events = Object.create(null)),
          (this._eventsCount = 0),
          this
        );
      }
      if (((e = n[t]), typeof e == "function")) this.removeListener(t, e);
      else if (e !== void 0)
        for (s = e.length - 1; s >= 0; s--) this.removeListener(t, e[s]);
      return this;
    };
    function tt(i, t, e) {
      var n = i._events;
      if (n === void 0) return [];
      var s = n[t];
      return s === void 0
        ? []
        : typeof s == "function"
          ? e
            ? [s.listener || s]
            : [s]
          : e
            ? Ft(s)
            : it(s, s.length);
    }
    O.prototype.listeners = function (t) {
      return tt(this, t, !0);
    };
    O.prototype.rawListeners = function (t) {
      return tt(this, t, !1);
    };
    O.listenerCount = function (i, t) {
      return typeof i.listenerCount == "function"
        ? i.listenerCount(t)
        : nt.call(i, t);
    };
    O.prototype.listenerCount = nt;
    function nt(i) {
      var t = this._events;
      if (t !== void 0) {
        var e = t[i];
        if (typeof e == "function") return 1;
        if (e !== void 0) return e.length;
      }
      return 0;
    }
    O.prototype.eventNames = function () {
      return this._eventsCount > 0 ? Se(this._events) : [];
    };
    function it(i, t) {
      for (var e = new Array(t), n = 0; n < t; ++n) e[n] = i[n];
      return e;
    }
    function Kt(i, t) {
      for (; t + 1 < i.length; t++) i[t] = i[t + 1];
      i.pop();
    }
    function Ft(i) {
      for (var t = new Array(i.length), e = 0; e < t.length; ++e)
        t[e] = i[e].listener || i[e];
      return t;
    }
    function Ht(i, t) {
      return new Promise(function (e, n) {
        function s(r) {
          (i.removeListener(t, o), n(r));
        }
        function o() {
          (typeof i.removeListener == "function" &&
            i.removeListener("error", s),
            e([].slice.call(arguments)));
        }
        (rt(i, t, o, { once: !0 }), t !== "error" && Bt(i, s, { once: !0 }));
      });
    }
    function Bt(i, t, e) {
      typeof i.on == "function" && rt(i, "error", t, e);
    }
    function rt(i, t, e, n) {
      if (typeof i.on == "function") n.once ? i.once(t, e) : i.on(t, e);
      else if (typeof i.addEventListener == "function")
        i.addEventListener(t, function s(o) {
          (n.once && i.removeEventListener(t, s), e(o));
        });
      else
        throw new TypeError(
          'The "emitter" argument must be of type EventEmitter. Received type ' +
            typeof i,
        );
    }
  });
  var $t = Ae((di, _t) => {
    var z = 0,
      j = 1,
      A = 2,
      L = 3,
      re = 4,
      oe = 5,
      S = 6,
      mt = 7,
      Pe = 8,
      vt = 9,
      Qn = 0,
      Xn = 1,
      Mn = 2,
      x = 0,
      Z = 1,
      B = 2,
      de = 3,
      se = 4,
      T = 5,
      q = 6,
      M = 7,
      ee = 8,
      Et = 3,
      X = 10,
      ei = 3,
      F = 9,
      Ne = 10;
    _t.exports = function (t, e, n) {
      var s,
        o,
        r,
        a,
        u,
        h,
        f,
        c,
        d,
        y,
        E = e.length,
        C = n.length,
        k = t.adjustSizes,
        D = t.barnesHutTheta * t.barnesHutTheta,
        I,
        G,
        _,
        $,
        V,
        m,
        w,
        l = [];
      for (r = 0; r < E; r += X)
        ((e[r + re] = e[r + A]),
          (e[r + oe] = e[r + L]),
          (e[r + A] = 0),
          (e[r + L] = 0));
      if (t.outboundAttractionDistribution) {
        for (I = 0, r = 0; r < E; r += X) I += e[r + S];
        I /= E / X;
      }
      if (t.barnesHutOptimize) {
        var b = 1 / 0,
          R = -1 / 0,
          H = 1 / 0,
          J = -1 / 0,
          W,
          te,
          ce;
        for (r = 0; r < E; r += X)
          ((b = Math.min(b, e[r + z])),
            (R = Math.max(R, e[r + z])),
            (H = Math.min(H, e[r + j])),
            (J = Math.max(J, e[r + j])));
        var ue = R - b,
          _e = J - H;
        for (
          ue > _e
            ? ((H -= (ue - _e) / 2), (J = H + ue))
            : ((b -= (_e - ue) / 2), (R = b + _e)),
            l[0 + x] = -1,
            l[0 + Z] = (b + R) / 2,
            l[0 + B] = (H + J) / 2,
            l[0 + de] = Math.max(R - b, J - H),
            l[0 + se] = -1,
            l[0 + T] = -1,
            l[0 + q] = 0,
            l[0 + M] = 0,
            l[0 + ee] = 0,
            s = 1,
            r = 0;
          r < E;
          r += X
        )
          for (o = 0, ce = Et; ;)
            if (l[o + T] >= 0) {
              (e[r + z] < l[o + Z]
                ? e[r + j] < l[o + B]
                  ? (W = l[o + T])
                  : (W = l[o + T] + F)
                : e[r + j] < l[o + B]
                  ? (W = l[o + T] + F * 2)
                  : (W = l[o + T] + F * 3),
                (l[o + M] =
                  (l[o + M] * l[o + q] + e[r + z] * e[r + S]) /
                  (l[o + q] + e[r + S])),
                (l[o + ee] =
                  (l[o + ee] * l[o + q] + e[r + j] * e[r + S]) /
                  (l[o + q] + e[r + S])),
                (l[o + q] += e[r + S]),
                (o = W));
              continue;
            } else if (l[o + x] < 0) {
              l[o + x] = r;
              break;
            } else {
              if (
                ((l[o + T] = s * F),
                (c = l[o + de] / 2),
                (d = l[o + T]),
                (l[d + x] = -1),
                (l[d + Z] = l[o + Z] - c),
                (l[d + B] = l[o + B] - c),
                (l[d + de] = c),
                (l[d + se] = d + F),
                (l[d + T] = -1),
                (l[d + q] = 0),
                (l[d + M] = 0),
                (l[d + ee] = 0),
                (d += F),
                (l[d + x] = -1),
                (l[d + Z] = l[o + Z] - c),
                (l[d + B] = l[o + B] + c),
                (l[d + de] = c),
                (l[d + se] = d + F),
                (l[d + T] = -1),
                (l[d + q] = 0),
                (l[d + M] = 0),
                (l[d + ee] = 0),
                (d += F),
                (l[d + x] = -1),
                (l[d + Z] = l[o + Z] + c),
                (l[d + B] = l[o + B] - c),
                (l[d + de] = c),
                (l[d + se] = d + F),
                (l[d + T] = -1),
                (l[d + q] = 0),
                (l[d + M] = 0),
                (l[d + ee] = 0),
                (d += F),
                (l[d + x] = -1),
                (l[d + Z] = l[o + Z] + c),
                (l[d + B] = l[o + B] + c),
                (l[d + de] = c),
                (l[d + se] = l[o + se]),
                (l[d + T] = -1),
                (l[d + q] = 0),
                (l[d + M] = 0),
                (l[d + ee] = 0),
                (s += 4),
                e[l[o + x] + z] < l[o + Z]
                  ? e[l[o + x] + j] < l[o + B]
                    ? (W = l[o + T])
                    : (W = l[o + T] + F)
                  : e[l[o + x] + j] < l[o + B]
                    ? (W = l[o + T] + F * 2)
                    : (W = l[o + T] + F * 3),
                (l[o + q] = e[l[o + x] + S]),
                (l[o + M] = e[l[o + x] + z]),
                (l[o + ee] = e[l[o + x] + j]),
                (l[W + x] = l[o + x]),
                (l[o + x] = -1),
                e[r + z] < l[o + Z]
                  ? e[r + j] < l[o + B]
                    ? (te = l[o + T])
                    : (te = l[o + T] + F)
                  : e[r + j] < l[o + B]
                    ? (te = l[o + T] + F * 2)
                    : (te = l[o + T] + F * 3),
                W === te)
              )
                if (ce--) {
                  o = W;
                  continue;
                } else {
                  ce = Et;
                  break;
                }
              l[te + x] = r;
              break;
            }
      }
      if (t.barnesHutOptimize)
        for (G = t.scalingRatio, r = 0; r < E; r += X)
          for (o = 0; ;)
            if (l[o + T] >= 0)
              if (
                ((m =
                  Math.pow(e[r + z] - l[o + M], 2) +
                  Math.pow(e[r + j] - l[o + ee], 2)),
                (y = l[o + de]),
                (4 * y * y) / m < D)
              ) {
                if (
                  ((_ = e[r + z] - l[o + M]),
                  ($ = e[r + j] - l[o + ee]),
                  k === !0
                    ? m > 0
                      ? ((w = (G * e[r + S] * l[o + q]) / m),
                        (e[r + A] += _ * w),
                        (e[r + L] += $ * w))
                      : m < 0 &&
                        ((w = (-G * e[r + S] * l[o + q]) / Math.sqrt(m)),
                        (e[r + A] += _ * w),
                        (e[r + L] += $ * w))
                    : m > 0 &&
                      ((w = (G * e[r + S] * l[o + q]) / m),
                      (e[r + A] += _ * w),
                      (e[r + L] += $ * w)),
                  (o = l[o + se]),
                  o < 0)
                )
                  break;
                continue;
              } else {
                o = l[o + T];
                continue;
              }
            else {
              if (
                ((h = l[o + x]),
                h >= 0 &&
                  h !== r &&
                  ((_ = e[r + z] - e[h + z]),
                  ($ = e[r + j] - e[h + j]),
                  (m = _ * _ + $ * $),
                  k === !0
                    ? m > 0
                      ? ((w = (G * e[r + S] * e[h + S]) / m),
                        (e[r + A] += _ * w),
                        (e[r + L] += $ * w))
                      : m < 0 &&
                        ((w = (-G * e[r + S] * e[h + S]) / Math.sqrt(m)),
                        (e[r + A] += _ * w),
                        (e[r + L] += $ * w))
                    : m > 0 &&
                      ((w = (G * e[r + S] * e[h + S]) / m),
                      (e[r + A] += _ * w),
                      (e[r + L] += $ * w))),
                (o = l[o + se]),
                o < 0)
              )
                break;
              continue;
            }
      else
        for (G = t.scalingRatio, a = 0; a < E; a += X)
          for (u = 0; u < a; u += X)
            ((_ = e[a + z] - e[u + z]),
              ($ = e[a + j] - e[u + j]),
              k === !0
                ? ((m = Math.sqrt(_ * _ + $ * $) - e[a + Pe] - e[u + Pe]),
                  m > 0
                    ? ((w = (G * e[a + S] * e[u + S]) / m / m),
                      (e[a + A] += _ * w),
                      (e[a + L] += $ * w),
                      (e[u + A] -= _ * w),
                      (e[u + L] -= $ * w))
                    : m < 0 &&
                      ((w = 100 * G * e[a + S] * e[u + S]),
                      (e[a + A] += _ * w),
                      (e[a + L] += $ * w),
                      (e[u + A] -= _ * w),
                      (e[u + L] -= $ * w)))
                : ((m = Math.sqrt(_ * _ + $ * $)),
                  m > 0 &&
                    ((w = (G * e[a + S] * e[u + S]) / m / m),
                    (e[a + A] += _ * w),
                    (e[a + L] += $ * w),
                    (e[u + A] -= _ * w),
                    (e[u + L] -= $ * w))));
      for (
        d = t.gravity / t.scalingRatio, G = t.scalingRatio, r = 0;
        r < E;
        r += X
      )
        ((w = 0),
          (_ = e[r + z]),
          ($ = e[r + j]),
          (m = Math.sqrt(Math.pow(_, 2) + Math.pow($, 2))),
          t.strongGravityMode
            ? m > 0 && (w = G * e[r + S] * d)
            : m > 0 && (w = (G * e[r + S] * d) / m),
          (e[r + A] -= _ * w),
          (e[r + L] -= $ * w));
      for (
        G = 1 * (t.outboundAttractionDistribution ? I : 1), f = 0;
        f < C;
        f += ei
      )
        ((a = n[f + Qn]),
          (u = n[f + Xn]),
          (c = n[f + Mn]),
          (V = Math.pow(c, t.edgeWeightInfluence)),
          (_ = e[a + z] - e[u + z]),
          ($ = e[a + j] - e[u + j]),
          k === !0
            ? ((m = Math.sqrt(_ * _ + $ * $) - e[a + Pe] - e[u + Pe]),
              t.linLogMode
                ? t.outboundAttractionDistribution
                  ? m > 0 && (w = (-G * V * Math.log(1 + m)) / m / e[a + S])
                  : m > 0 && (w = (-G * V * Math.log(1 + m)) / m)
                : t.outboundAttractionDistribution
                  ? m > 0 && (w = (-G * V) / e[a + S])
                  : m > 0 && (w = -G * V))
            : ((m = Math.sqrt(Math.pow(_, 2) + Math.pow($, 2))),
              t.linLogMode
                ? t.outboundAttractionDistribution
                  ? m > 0 && (w = (-G * V * Math.log(1 + m)) / m / e[a + S])
                  : m > 0 && (w = (-G * V * Math.log(1 + m)) / m)
                : t.outboundAttractionDistribution
                  ? ((m = 1), (w = (-G * V) / e[a + S]))
                  : ((m = 1), (w = -G * V))),
          m > 0 &&
            ((e[a + A] += _ * w),
            (e[a + L] += $ * w),
            (e[u + A] -= _ * w),
            (e[u + L] -= $ * w)));
      var $e, we, Ge, he, ke, De;
      if (k === !0)
        for (r = 0; r < E; r += X)
          e[r + vt] !== 1 &&
            (($e = Math.sqrt(Math.pow(e[r + A], 2) + Math.pow(e[r + L], 2))),
            $e > Ne &&
              ((e[r + A] = (e[r + A] * Ne) / $e),
              (e[r + L] = (e[r + L] * Ne) / $e)),
            (we =
              e[r + S] *
              Math.sqrt(
                (e[r + re] - e[r + A]) * (e[r + re] - e[r + A]) +
                  (e[r + oe] - e[r + L]) * (e[r + oe] - e[r + L]),
              )),
            (Ge =
              Math.sqrt(
                (e[r + re] + e[r + A]) * (e[r + re] + e[r + A]) +
                  (e[r + oe] + e[r + L]) * (e[r + oe] + e[r + L]),
              ) / 2),
            (he = (0.1 * Math.log(1 + Ge)) / (1 + Math.sqrt(we))),
            (ke = e[r + z] + e[r + A] * (he / t.slowDown)),
            (e[r + z] = ke),
            (De = e[r + j] + e[r + L] * (he / t.slowDown)),
            (e[r + j] = De));
      else
        for (r = 0; r < E; r += X)
          e[r + vt] !== 1 &&
            ((we =
              e[r + S] *
              Math.sqrt(
                (e[r + re] - e[r + A]) * (e[r + re] - e[r + A]) +
                  (e[r + oe] - e[r + L]) * (e[r + oe] - e[r + L]),
              )),
            (Ge =
              Math.sqrt(
                (e[r + re] + e[r + A]) * (e[r + re] + e[r + A]) +
                  (e[r + oe] + e[r + L]) * (e[r + oe] + e[r + L]),
              ) / 2),
            (he = (e[r + mt] * Math.log(1 + Ge)) / (1 + Math.sqrt(we))),
            (e[r + mt] = Math.min(
              1,
              Math.sqrt(
                (he * (Math.pow(e[r + A], 2) + Math.pow(e[r + L], 2))) /
                  (1 + Math.sqrt(we)),
              ),
            )),
            (ke = e[r + z] + e[r + A] * (he / t.slowDown)),
            (e[r + z] = ke),
            (De = e[r + j] + e[r + L] * (he / t.slowDown)),
            (e[r + j] = De));
      return {};
    };
  });
  var kt = Ae((ae) => {
    var Ee = 10,
      Gt = 3;
    ae.assign = function (i) {
      i = i || {};
      var t = Array.prototype.slice.call(arguments).slice(1),
        e,
        n,
        s;
      for (e = 0, s = t.length; e < s; e++)
        if (t[e]) for (n in t[e]) i[n] = t[e][n];
      return i;
    };
    ae.validateSettings = function (i) {
      return "linLogMode" in i && typeof i.linLogMode != "boolean"
        ? { message: "the `linLogMode` setting should be a boolean." }
        : "outboundAttractionDistribution" in i &&
            typeof i.outboundAttractionDistribution != "boolean"
          ? {
              message:
                "the `outboundAttractionDistribution` setting should be a boolean.",
            }
          : "adjustSizes" in i && typeof i.adjustSizes != "boolean"
            ? { message: "the `adjustSizes` setting should be a boolean." }
            : "edgeWeightInfluence" in i &&
                typeof i.edgeWeightInfluence != "number"
              ? {
                  message:
                    "the `edgeWeightInfluence` setting should be a number.",
                }
              : "scalingRatio" in i &&
                  !(typeof i.scalingRatio == "number" && i.scalingRatio >= 0)
                ? {
                    message:
                      "the `scalingRatio` setting should be a number >= 0.",
                  }
                : "strongGravityMode" in i &&
                    typeof i.strongGravityMode != "boolean"
                  ? {
                      message:
                        "the `strongGravityMode` setting should be a boolean.",
                    }
                  : "gravity" in i &&
                      !(typeof i.gravity == "number" && i.gravity >= 0)
                    ? {
                        message:
                          "the `gravity` setting should be a number >= 0.",
                      }
                    : "slowDown" in i &&
                        !(typeof i.slowDown == "number" || i.slowDown >= 0)
                      ? {
                          message:
                            "the `slowDown` setting should be a number >= 0.",
                        }
                      : "barnesHutOptimize" in i &&
                          typeof i.barnesHutOptimize != "boolean"
                        ? {
                            message:
                              "the `barnesHutOptimize` setting should be a boolean.",
                          }
                        : "barnesHutTheta" in i &&
                            !(
                              typeof i.barnesHutTheta == "number" &&
                              i.barnesHutTheta >= 0
                            )
                          ? {
                              message:
                                "the `barnesHutTheta` setting should be a number >= 0.",
                            }
                          : null;
    };
    ae.graphToByteArrays = function (i, t) {
      var e = i.order,
        n = i.size,
        s = {},
        o,
        r = new Float32Array(e * Ee),
        a = new Float32Array(n * Gt);
      return (
        (o = 0),
        i.forEachNode(function (u, h) {
          ((s[u] = o),
            (r[o] = h.x),
            (r[o + 1] = h.y),
            (r[o + 2] = 0),
            (r[o + 3] = 0),
            (r[o + 4] = 0),
            (r[o + 5] = 0),
            (r[o + 6] = 1),
            (r[o + 7] = 1),
            (r[o + 8] = h.size || 1),
            (r[o + 9] = h.fixed ? 1 : 0),
            (o += Ee));
        }),
        (o = 0),
        i.forEachEdge(function (u, h, f, c, d, y, E) {
          var C = s[f],
            k = s[c],
            D = t(u, h, f, c, d, y, E);
          ((r[C + 6] += D),
            (r[k + 6] += D),
            (a[o] = C),
            (a[o + 1] = k),
            (a[o + 2] = D),
            (o += Gt));
        }),
        { nodes: r, edges: a }
      );
    };
    ae.assignLayoutChanges = function (i, t, e) {
      var n = 0;
      i.updateEachNodeAttributes(function (s, o) {
        return ((o.x = t[n]), (o.y = t[n + 1]), (n += Ee), e ? e(s, o) : o);
      });
    };
    ae.readGraphPositions = function (i, t) {
      var e = 0;
      i.forEachNode(function (n, s) {
        ((t[e] = s.x), (t[e + 1] = s.y), (e += Ee));
      });
    };
    ae.collectLayoutChanges = function (i, t, e) {
      for (
        var n = i.nodes(), s = {}, o = 0, r = 0, a = t.length;
        o < a;
        o += Ee
      ) {
        if (e) {
          var u = Object.assign({}, i.getNodeAttributes(n[r]));
          ((u.x = t[o]),
            (u.y = t[o + 1]),
            (u = e(n[r], u)),
            (s[n[r]] = { x: u.x, y: u.y }));
        } else s[n[r]] = { x: t[o], y: t[o + 1] };
        r++;
      }
      return s;
    };
    ae.createWorker = function (t) {
      var e = window.URL || window.webkitURL,
        n = t.toString(),
        s = e.createObjectURL(
          new Blob(["(" + n + ").call(this);"], { type: "text/javascript" }),
        ),
        o = new Worker(s);
      return (e.revokeObjectURL(s), o);
    };
  });
  var At = Ae((fi, Dt) => {
    Dt.exports = {
      linLogMode: !1,
      outboundAttractionDistribution: !1,
      adjustSizes: !1,
      edgeWeightInfluence: 1,
      scalingRatio: 1,
      strongGravityMode: !1,
      gravity: 1,
      slowDown: 1,
      barnesHutOptimize: !1,
      barnesHutTheta: 0.5,
    };
  });
  var ht = Le(ot(), 1);
  function qt() {
    let i = arguments[0];
    for (let t = 1, e = arguments.length; t < e; t++)
      if (arguments[t]) for (let n in arguments[t]) i[n] = arguments[t][n];
    return i;
  }
  var P = qt;
  typeof Object.assign == "function" && (P = Object.assign);
  function Y(i, t, e, n) {
    let s = i._nodes.get(t),
      o = null;
    return (
      s &&
        (n === "mixed"
          ? (o = (s.out && s.out[e]) || (s.undirected && s.undirected[e]))
          : n === "directed"
            ? (o = s.out && s.out[e])
            : (o = s.undirected && s.undirected[e])),
      o
    );
  }
  function K(i) {
    return typeof i == "object" && i !== null;
  }
  function dt(i) {
    let t;
    for (t in i) return !1;
    return !0;
  }
  function N(i, t, e) {
    Object.defineProperty(i, t, {
      enumerable: !1,
      configurable: !1,
      writable: !0,
      value: e,
    });
  }
  function Q(i, t, e) {
    let n = { enumerable: !0, configurable: !0 };
    (typeof e == "function" ? (n.get = e) : ((n.value = e), (n.writable = !1)),
      Object.defineProperty(i, t, n));
  }
  function st(i) {
    return !(!K(i) || (i.attributes && !Array.isArray(i.attributes)));
  }
  function Vt() {
    let i = Math.floor(Math.random() * 256) & 255;
    return () => i++;
  }
  function ne() {
    let i = arguments,
      t = null,
      e = -1;
    return {
      [Symbol.iterator]() {
        return this;
      },
      next() {
        let n = null;
        do {
          if (t === null) {
            if ((e++, e >= i.length)) return { done: !0 };
            t = i[e][Symbol.iterator]();
          }
          if (((n = t.next()), n.done)) {
            t = null;
            continue;
          }
          break;
        } while (!0);
        return n;
      },
    };
  }
  function pe() {
    return {
      [Symbol.iterator]() {
        return this;
      },
      next() {
        return { done: !0 };
      },
    };
  }
  var ve = class extends Error {
      constructor(t) {
        (super(), (this.name = "GraphError"), (this.message = t));
      }
    },
    g = class i extends ve {
      constructor(t) {
        (super(t),
          (this.name = "InvalidArgumentsGraphError"),
          typeof Error.captureStackTrace == "function" &&
            Error.captureStackTrace(this, i.prototype.constructor));
      }
    },
    p = class i extends ve {
      constructor(t) {
        (super(t),
          (this.name = "NotFoundGraphError"),
          typeof Error.captureStackTrace == "function" &&
            Error.captureStackTrace(this, i.prototype.constructor));
      }
    },
    v = class i extends ve {
      constructor(t) {
        (super(t),
          (this.name = "UsageGraphError"),
          typeof Error.captureStackTrace == "function" &&
            Error.captureStackTrace(this, i.prototype.constructor));
      }
    };
  function ct(i, t) {
    ((this.key = i), (this.attributes = t), this.clear());
  }
  ct.prototype.clear = function () {
    ((this.inDegree = 0),
      (this.outDegree = 0),
      (this.undirectedDegree = 0),
      (this.undirectedLoops = 0),
      (this.directedLoops = 0),
      (this.in = {}),
      (this.out = {}),
      (this.undirected = {}));
  };
  function ft(i, t) {
    ((this.key = i), (this.attributes = t), this.clear());
  }
  ft.prototype.clear = function () {
    ((this.inDegree = 0),
      (this.outDegree = 0),
      (this.directedLoops = 0),
      (this.in = {}),
      (this.out = {}));
  };
  function lt(i, t) {
    ((this.key = i), (this.attributes = t), this.clear());
  }
  lt.prototype.clear = function () {
    ((this.undirectedDegree = 0),
      (this.undirectedLoops = 0),
      (this.undirected = {}));
  };
  function ge(i, t, e, n, s) {
    ((this.key = t),
      (this.attributes = s),
      (this.undirected = i),
      (this.source = e),
      (this.target = n));
  }
  ge.prototype.attach = function () {
    let i = "out",
      t = "in";
    this.undirected && (i = t = "undirected");
    let e = this.source.key,
      n = this.target.key;
    ((this.source[i][n] = this),
      !(this.undirected && e === n) && (this.target[t][e] = this));
  };
  ge.prototype.attachMulti = function () {
    let i = "out",
      t = "in",
      e = this.source.key,
      n = this.target.key;
    this.undirected && (i = t = "undirected");
    let s = this.source[i],
      o = s[n];
    if (typeof o == "undefined") {
      ((s[n] = this),
        (this.undirected && e === n) || (this.target[t][e] = this));
      return;
    }
    ((o.previous = this),
      (this.next = o),
      (s[n] = this),
      (this.target[t][e] = this));
  };
  ge.prototype.detach = function () {
    let i = this.source.key,
      t = this.target.key,
      e = "out",
      n = "in";
    (this.undirected && (e = n = "undirected"),
      delete this.source[e][t],
      delete this.target[n][i]);
  };
  ge.prototype.detachMulti = function () {
    let i = this.source.key,
      t = this.target.key,
      e = "out",
      n = "in";
    (this.undirected && (e = n = "undirected"),
      this.previous === void 0
        ? this.next === void 0
          ? (delete this.source[e][t], delete this.target[n][i])
          : ((this.next.previous = void 0),
            (this.source[e][t] = this.next),
            (this.target[n][i] = this.next))
        : ((this.previous.next = this.next),
          this.next !== void 0 && (this.next.previous = this.previous)));
  };
  var pt = 0,
    gt = 1,
    Nt = 2,
    yt = 3;
  function ie(i, t, e, n, s, o, r) {
    let a, u, h, f;
    if (((n = "" + n), e === pt)) {
      if (((a = i._nodes.get(n)), !a))
        throw new p(`Graph.${t}: could not find the "${n}" node in the graph.`);
      ((h = s), (f = o));
    } else if (e === yt) {
      if (((s = "" + s), (u = i._edges.get(s)), !u))
        throw new p(`Graph.${t}: could not find the "${s}" edge in the graph.`);
      let c = u.source.key,
        d = u.target.key;
      if (n === c) a = u.target;
      else if (n === d) a = u.source;
      else
        throw new p(
          `Graph.${t}: the "${n}" node is not attached to the "${s}" edge (${c}, ${d}).`,
        );
      ((h = o), (f = r));
    } else {
      if (((u = i._edges.get(n)), !u))
        throw new p(`Graph.${t}: could not find the "${n}" edge in the graph.`);
      (e === gt ? (a = u.source) : (a = u.target), (h = s), (f = o));
    }
    return [a, h, f];
  }
  function Yt(i, t, e) {
    i.prototype[t] = function (n, s, o) {
      let [r, a] = ie(this, t, e, n, s, o);
      return r.attributes[a];
    };
  }
  function Zt(i, t, e) {
    i.prototype[t] = function (n, s) {
      let [o] = ie(this, t, e, n, s);
      return o.attributes;
    };
  }
  function Jt(i, t, e) {
    i.prototype[t] = function (n, s, o) {
      let [r, a] = ie(this, t, e, n, s, o);
      return r.attributes.hasOwnProperty(a);
    };
  }
  function Qt(i, t, e) {
    i.prototype[t] = function (n, s, o, r) {
      let [a, u, h] = ie(this, t, e, n, s, o, r);
      return (
        (a.attributes[u] = h),
        this.emit("nodeAttributesUpdated", {
          key: a.key,
          type: "set",
          attributes: a.attributes,
          name: u,
        }),
        this
      );
    };
  }
  function Xt(i, t, e) {
    i.prototype[t] = function (n, s, o, r) {
      let [a, u, h] = ie(this, t, e, n, s, o, r);
      if (typeof h != "function")
        throw new g(`Graph.${t}: updater should be a function.`);
      let f = a.attributes,
        c = h(f[u]);
      return (
        (f[u] = c),
        this.emit("nodeAttributesUpdated", {
          key: a.key,
          type: "set",
          attributes: a.attributes,
          name: u,
        }),
        this
      );
    };
  }
  function Mt(i, t, e) {
    i.prototype[t] = function (n, s, o) {
      let [r, a] = ie(this, t, e, n, s, o);
      return (
        delete r.attributes[a],
        this.emit("nodeAttributesUpdated", {
          key: r.key,
          type: "remove",
          attributes: r.attributes,
          name: a,
        }),
        this
      );
    };
  }
  function en(i, t, e) {
    i.prototype[t] = function (n, s, o) {
      let [r, a] = ie(this, t, e, n, s, o);
      if (!K(a))
        throw new g(`Graph.${t}: provided attributes are not a plain object.`);
      return (
        (r.attributes = a),
        this.emit("nodeAttributesUpdated", {
          key: r.key,
          type: "replace",
          attributes: r.attributes,
        }),
        this
      );
    };
  }
  function tn(i, t, e) {
    i.prototype[t] = function (n, s, o) {
      let [r, a] = ie(this, t, e, n, s, o);
      if (!K(a))
        throw new g(`Graph.${t}: provided attributes are not a plain object.`);
      return (
        P(r.attributes, a),
        this.emit("nodeAttributesUpdated", {
          key: r.key,
          type: "merge",
          attributes: r.attributes,
          data: a,
        }),
        this
      );
    };
  }
  function nn(i, t, e) {
    i.prototype[t] = function (n, s, o) {
      let [r, a] = ie(this, t, e, n, s, o);
      if (typeof a != "function")
        throw new g(`Graph.${t}: provided updater is not a function.`);
      return (
        (r.attributes = a(r.attributes)),
        this.emit("nodeAttributesUpdated", {
          key: r.key,
          type: "update",
          attributes: r.attributes,
        }),
        this
      );
    };
  }
  var rn = [
    { name: (i) => `get${i}Attribute`, attacher: Yt },
    { name: (i) => `get${i}Attributes`, attacher: Zt },
    { name: (i) => `has${i}Attribute`, attacher: Jt },
    { name: (i) => `set${i}Attribute`, attacher: Qt },
    { name: (i) => `update${i}Attribute`, attacher: Xt },
    { name: (i) => `remove${i}Attribute`, attacher: Mt },
    { name: (i) => `replace${i}Attributes`, attacher: en },
    { name: (i) => `merge${i}Attributes`, attacher: tn },
    { name: (i) => `update${i}Attributes`, attacher: nn },
  ];
  function on(i) {
    rn.forEach(function ({ name: t, attacher: e }) {
      (e(i, t("Node"), pt),
        e(i, t("Source"), gt),
        e(i, t("Target"), Nt),
        e(i, t("Opposite"), yt));
    });
  }
  function sn(i, t, e) {
    i.prototype[t] = function (n, s) {
      let o;
      if (this.type !== "mixed" && e !== "mixed" && e !== this.type)
        throw new v(
          `Graph.${t}: cannot find this type of edges in your ${this.type} graph.`,
        );
      if (arguments.length > 2) {
        if (this.multi)
          throw new v(
            `Graph.${t}: cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about.`,
          );
        let r = "" + n,
          a = "" + s;
        if (((s = arguments[2]), (o = Y(this, r, a, e)), !o))
          throw new p(
            `Graph.${t}: could not find an edge for the given path ("${r}" - "${a}").`,
          );
      } else {
        if (e !== "mixed")
          throw new v(
            `Graph.${t}: calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type.`,
          );
        if (((n = "" + n), (o = this._edges.get(n)), !o))
          throw new p(
            `Graph.${t}: could not find the "${n}" edge in the graph.`,
          );
      }
      return o.attributes[s];
    };
  }
  function an(i, t, e) {
    i.prototype[t] = function (n) {
      let s;
      if (this.type !== "mixed" && e !== "mixed" && e !== this.type)
        throw new v(
          `Graph.${t}: cannot find this type of edges in your ${this.type} graph.`,
        );
      if (arguments.length > 1) {
        if (this.multi)
          throw new v(
            `Graph.${t}: cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about.`,
          );
        let o = "" + n,
          r = "" + arguments[1];
        if (((s = Y(this, o, r, e)), !s))
          throw new p(
            `Graph.${t}: could not find an edge for the given path ("${o}" - "${r}").`,
          );
      } else {
        if (e !== "mixed")
          throw new v(
            `Graph.${t}: calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type.`,
          );
        if (((n = "" + n), (s = this._edges.get(n)), !s))
          throw new p(
            `Graph.${t}: could not find the "${n}" edge in the graph.`,
          );
      }
      return s.attributes;
    };
  }
  function un(i, t, e) {
    i.prototype[t] = function (n, s) {
      let o;
      if (this.type !== "mixed" && e !== "mixed" && e !== this.type)
        throw new v(
          `Graph.${t}: cannot find this type of edges in your ${this.type} graph.`,
        );
      if (arguments.length > 2) {
        if (this.multi)
          throw new v(
            `Graph.${t}: cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about.`,
          );
        let r = "" + n,
          a = "" + s;
        if (((s = arguments[2]), (o = Y(this, r, a, e)), !o))
          throw new p(
            `Graph.${t}: could not find an edge for the given path ("${r}" - "${a}").`,
          );
      } else {
        if (e !== "mixed")
          throw new v(
            `Graph.${t}: calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type.`,
          );
        if (((n = "" + n), (o = this._edges.get(n)), !o))
          throw new p(
            `Graph.${t}: could not find the "${n}" edge in the graph.`,
          );
      }
      return o.attributes.hasOwnProperty(s);
    };
  }
  function hn(i, t, e) {
    i.prototype[t] = function (n, s, o) {
      let r;
      if (this.type !== "mixed" && e !== "mixed" && e !== this.type)
        throw new v(
          `Graph.${t}: cannot find this type of edges in your ${this.type} graph.`,
        );
      if (arguments.length > 3) {
        if (this.multi)
          throw new v(
            `Graph.${t}: cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about.`,
          );
        let a = "" + n,
          u = "" + s;
        if (
          ((s = arguments[2]), (o = arguments[3]), (r = Y(this, a, u, e)), !r)
        )
          throw new p(
            `Graph.${t}: could not find an edge for the given path ("${a}" - "${u}").`,
          );
      } else {
        if (e !== "mixed")
          throw new v(
            `Graph.${t}: calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type.`,
          );
        if (((n = "" + n), (r = this._edges.get(n)), !r))
          throw new p(
            `Graph.${t}: could not find the "${n}" edge in the graph.`,
          );
      }
      return (
        (r.attributes[s] = o),
        this.emit("edgeAttributesUpdated", {
          key: r.key,
          type: "set",
          attributes: r.attributes,
          name: s,
        }),
        this
      );
    };
  }
  function dn(i, t, e) {
    i.prototype[t] = function (n, s, o) {
      let r;
      if (this.type !== "mixed" && e !== "mixed" && e !== this.type)
        throw new v(
          `Graph.${t}: cannot find this type of edges in your ${this.type} graph.`,
        );
      if (arguments.length > 3) {
        if (this.multi)
          throw new v(
            `Graph.${t}: cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about.`,
          );
        let a = "" + n,
          u = "" + s;
        if (
          ((s = arguments[2]), (o = arguments[3]), (r = Y(this, a, u, e)), !r)
        )
          throw new p(
            `Graph.${t}: could not find an edge for the given path ("${a}" - "${u}").`,
          );
      } else {
        if (e !== "mixed")
          throw new v(
            `Graph.${t}: calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type.`,
          );
        if (((n = "" + n), (r = this._edges.get(n)), !r))
          throw new p(
            `Graph.${t}: could not find the "${n}" edge in the graph.`,
          );
      }
      if (typeof o != "function")
        throw new g(`Graph.${t}: updater should be a function.`);
      return (
        (r.attributes[s] = o(r.attributes[s])),
        this.emit("edgeAttributesUpdated", {
          key: r.key,
          type: "set",
          attributes: r.attributes,
          name: s,
        }),
        this
      );
    };
  }
  function cn(i, t, e) {
    i.prototype[t] = function (n, s) {
      let o;
      if (this.type !== "mixed" && e !== "mixed" && e !== this.type)
        throw new v(
          `Graph.${t}: cannot find this type of edges in your ${this.type} graph.`,
        );
      if (arguments.length > 2) {
        if (this.multi)
          throw new v(
            `Graph.${t}: cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about.`,
          );
        let r = "" + n,
          a = "" + s;
        if (((s = arguments[2]), (o = Y(this, r, a, e)), !o))
          throw new p(
            `Graph.${t}: could not find an edge for the given path ("${r}" - "${a}").`,
          );
      } else {
        if (e !== "mixed")
          throw new v(
            `Graph.${t}: calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type.`,
          );
        if (((n = "" + n), (o = this._edges.get(n)), !o))
          throw new p(
            `Graph.${t}: could not find the "${n}" edge in the graph.`,
          );
      }
      return (
        delete o.attributes[s],
        this.emit("edgeAttributesUpdated", {
          key: o.key,
          type: "remove",
          attributes: o.attributes,
          name: s,
        }),
        this
      );
    };
  }
  function fn(i, t, e) {
    i.prototype[t] = function (n, s) {
      let o;
      if (this.type !== "mixed" && e !== "mixed" && e !== this.type)
        throw new v(
          `Graph.${t}: cannot find this type of edges in your ${this.type} graph.`,
        );
      if (arguments.length > 2) {
        if (this.multi)
          throw new v(
            `Graph.${t}: cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about.`,
          );
        let r = "" + n,
          a = "" + s;
        if (((s = arguments[2]), (o = Y(this, r, a, e)), !o))
          throw new p(
            `Graph.${t}: could not find an edge for the given path ("${r}" - "${a}").`,
          );
      } else {
        if (e !== "mixed")
          throw new v(
            `Graph.${t}: calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type.`,
          );
        if (((n = "" + n), (o = this._edges.get(n)), !o))
          throw new p(
            `Graph.${t}: could not find the "${n}" edge in the graph.`,
          );
      }
      if (!K(s))
        throw new g(`Graph.${t}: provided attributes are not a plain object.`);
      return (
        (o.attributes = s),
        this.emit("edgeAttributesUpdated", {
          key: o.key,
          type: "replace",
          attributes: o.attributes,
        }),
        this
      );
    };
  }
  function ln(i, t, e) {
    i.prototype[t] = function (n, s) {
      let o;
      if (this.type !== "mixed" && e !== "mixed" && e !== this.type)
        throw new v(
          `Graph.${t}: cannot find this type of edges in your ${this.type} graph.`,
        );
      if (arguments.length > 2) {
        if (this.multi)
          throw new v(
            `Graph.${t}: cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about.`,
          );
        let r = "" + n,
          a = "" + s;
        if (((s = arguments[2]), (o = Y(this, r, a, e)), !o))
          throw new p(
            `Graph.${t}: could not find an edge for the given path ("${r}" - "${a}").`,
          );
      } else {
        if (e !== "mixed")
          throw new v(
            `Graph.${t}: calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type.`,
          );
        if (((n = "" + n), (o = this._edges.get(n)), !o))
          throw new p(
            `Graph.${t}: could not find the "${n}" edge in the graph.`,
          );
      }
      if (!K(s))
        throw new g(`Graph.${t}: provided attributes are not a plain object.`);
      return (
        P(o.attributes, s),
        this.emit("edgeAttributesUpdated", {
          key: o.key,
          type: "merge",
          attributes: o.attributes,
          data: s,
        }),
        this
      );
    };
  }
  function pn(i, t, e) {
    i.prototype[t] = function (n, s) {
      let o;
      if (this.type !== "mixed" && e !== "mixed" && e !== this.type)
        throw new v(
          `Graph.${t}: cannot find this type of edges in your ${this.type} graph.`,
        );
      if (arguments.length > 2) {
        if (this.multi)
          throw new v(
            `Graph.${t}: cannot use a {source,target} combo when asking about an edge's attributes in a MultiGraph since we cannot infer the one you want information about.`,
          );
        let r = "" + n,
          a = "" + s;
        if (((s = arguments[2]), (o = Y(this, r, a, e)), !o))
          throw new p(
            `Graph.${t}: could not find an edge for the given path ("${r}" - "${a}").`,
          );
      } else {
        if (e !== "mixed")
          throw new v(
            `Graph.${t}: calling this method with only a key (vs. a source and target) does not make sense since an edge with this key could have the other type.`,
          );
        if (((n = "" + n), (o = this._edges.get(n)), !o))
          throw new p(
            `Graph.${t}: could not find the "${n}" edge in the graph.`,
          );
      }
      if (typeof s != "function")
        throw new g(`Graph.${t}: provided updater is not a function.`);
      return (
        (o.attributes = s(o.attributes)),
        this.emit("edgeAttributesUpdated", {
          key: o.key,
          type: "update",
          attributes: o.attributes,
        }),
        this
      );
    };
  }
  var gn = [
    { name: (i) => `get${i}Attribute`, attacher: sn },
    { name: (i) => `get${i}Attributes`, attacher: an },
    { name: (i) => `has${i}Attribute`, attacher: un },
    { name: (i) => `set${i}Attribute`, attacher: hn },
    { name: (i) => `update${i}Attribute`, attacher: dn },
    { name: (i) => `remove${i}Attribute`, attacher: cn },
    { name: (i) => `replace${i}Attributes`, attacher: fn },
    { name: (i) => `merge${i}Attributes`, attacher: ln },
    { name: (i) => `update${i}Attributes`, attacher: pn },
  ];
  function yn(i) {
    gn.forEach(function ({ name: t, attacher: e }) {
      (e(i, t("Edge"), "mixed"),
        e(i, t("DirectedEdge"), "directed"),
        e(i, t("UndirectedEdge"), "undirected"));
    });
  }
  var wn = [
    { name: "edges", type: "mixed" },
    { name: "inEdges", type: "directed", direction: "in" },
    { name: "outEdges", type: "directed", direction: "out" },
    { name: "inboundEdges", type: "mixed", direction: "in" },
    { name: "outboundEdges", type: "mixed", direction: "out" },
    { name: "directedEdges", type: "directed" },
    { name: "undirectedEdges", type: "undirected" },
  ];
  function bn(i, t, e, n) {
    let s = !1;
    for (let o in t) {
      if (o === n) continue;
      let r = t[o];
      if (
        ((s = e(
          r.key,
          r.attributes,
          r.source.key,
          r.target.key,
          r.source.attributes,
          r.target.attributes,
          r.undirected,
        )),
        i && s)
      )
        return r.key;
    }
  }
  function mn(i, t, e, n) {
    let s,
      o,
      r,
      a = !1;
    for (let u in t)
      if (u !== n) {
        s = t[u];
        do {
          if (
            ((o = s.source),
            (r = s.target),
            (a = e(
              s.key,
              s.attributes,
              o.key,
              r.key,
              o.attributes,
              r.attributes,
              s.undirected,
            )),
            i && a)
          )
            return s.key;
          s = s.next;
        } while (s !== void 0);
      }
  }
  function Fe(i, t) {
    let e = Object.keys(i),
      n = e.length,
      s,
      o = 0;
    return {
      [Symbol.iterator]() {
        return this;
      },
      next() {
        do
          if (s) s = s.next;
          else {
            if (o >= n) return { done: !0 };
            let r = e[o++];
            if (r === t) {
              s = void 0;
              continue;
            }
            s = i[r];
          }
        while (!s);
        return {
          done: !1,
          value: {
            edge: s.key,
            attributes: s.attributes,
            source: s.source.key,
            target: s.target.key,
            sourceAttributes: s.source.attributes,
            targetAttributes: s.target.attributes,
            undirected: s.undirected,
          },
        };
      },
    };
  }
  function vn(i, t, e, n) {
    let s = t[e];
    if (!s) return;
    let o = s.source,
      r = s.target;
    if (
      n(
        s.key,
        s.attributes,
        o.key,
        r.key,
        o.attributes,
        r.attributes,
        s.undirected,
      ) &&
      i
    )
      return s.key;
  }
  function En(i, t, e, n) {
    let s = t[e];
    if (!s) return;
    let o = !1;
    do {
      if (
        ((o = n(
          s.key,
          s.attributes,
          s.source.key,
          s.target.key,
          s.source.attributes,
          s.target.attributes,
          s.undirected,
        )),
        i && o)
      )
        return s.key;
      s = s.next;
    } while (s !== void 0);
  }
  function He(i, t) {
    let e = i[t];
    if (e.next !== void 0)
      return {
        [Symbol.iterator]() {
          return this;
        },
        next() {
          if (!e) return { done: !0 };
          let s = {
            edge: e.key,
            attributes: e.attributes,
            source: e.source.key,
            target: e.target.key,
            sourceAttributes: e.source.attributes,
            targetAttributes: e.target.attributes,
            undirected: e.undirected,
          };
          return ((e = e.next), { done: !1, value: s });
        },
      };
    let n = !1;
    return {
      [Symbol.iterator]() {
        return this;
      },
      next() {
        return n === !0
          ? { done: !0 }
          : ((n = !0),
            {
              done: !1,
              value: {
                edge: e.key,
                attributes: e.attributes,
                source: e.source.key,
                target: e.target.key,
                sourceAttributes: e.source.attributes,
                targetAttributes: e.target.attributes,
                undirected: e.undirected,
              },
            });
      },
    };
  }
  function _n(i, t) {
    if (i.size === 0) return [];
    if (t === "mixed" || t === i.type) return Array.from(i._edges.keys());
    let e = t === "undirected" ? i.undirectedSize : i.directedSize,
      n = new Array(e),
      s = t === "undirected",
      o = i._edges.values(),
      r = 0,
      a,
      u;
    for (; (a = o.next()), a.done !== !0;)
      ((u = a.value), u.undirected === s && (n[r++] = u.key));
    return n;
  }
  function wt(i, t, e, n) {
    if (t.size === 0) return;
    let s = e !== "mixed" && e !== t.type,
      o = e === "undirected",
      r,
      a,
      u = !1,
      h = t._edges.values();
    for (; (r = h.next()), r.done !== !0;) {
      if (((a = r.value), s && a.undirected !== o)) continue;
      let { key: f, attributes: c, source: d, target: y } = a;
      if (
        ((u = n(f, c, d.key, y.key, d.attributes, y.attributes, a.undirected)),
        i && u)
      )
        return f;
    }
  }
  function $n(i, t) {
    if (i.size === 0) return pe();
    let e = t !== "mixed" && t !== i.type,
      n = t === "undirected",
      s = i._edges.values();
    return {
      [Symbol.iterator]() {
        return this;
      },
      next() {
        let o, r;
        for (;;) {
          if (((o = s.next()), o.done)) return o;
          if (((r = o.value), !(e && r.undirected !== n))) break;
        }
        return {
          value: {
            edge: r.key,
            attributes: r.attributes,
            source: r.source.key,
            target: r.target.key,
            sourceAttributes: r.source.attributes,
            targetAttributes: r.target.attributes,
            undirected: r.undirected,
          },
          done: !1,
        };
      },
    };
  }
  function Be(i, t, e, n, s, o) {
    let r = t ? mn : bn,
      a;
    if (
      (e !== "undirected" &&
        ((n !== "out" && ((a = r(i, s.in, o)), i && a)) ||
          (n !== "in" &&
            ((a = r(i, s.out, o, n ? void 0 : s.key)), i && a)))) ||
      (e !== "directed" && ((a = r(i, s.undirected, o)), i && a))
    )
      return a;
  }
  function Gn(i, t, e, n) {
    let s = [];
    return (
      Be(!1, i, t, e, n, function (o) {
        s.push(o);
      }),
      s
    );
  }
  function kn(i, t, e) {
    let n = pe();
    return (
      i !== "undirected" &&
        (t !== "out" && typeof e.in != "undefined" && (n = ne(n, Fe(e.in))),
        t !== "in" &&
          typeof e.out != "undefined" &&
          (n = ne(n, Fe(e.out, t ? void 0 : e.key)))),
      i !== "directed" &&
        typeof e.undirected != "undefined" &&
        (n = ne(n, Fe(e.undirected))),
      n
    );
  }
  function qe(i, t, e, n, s, o, r) {
    let a = e ? En : vn,
      u;
    if (
      (t !== "undirected" &&
        ((typeof s.in != "undefined" &&
          n !== "out" &&
          ((u = a(i, s.in, o, r)), i && u)) ||
          (typeof s.out != "undefined" &&
            n !== "in" &&
            (n || s.key !== o) &&
            ((u = a(i, s.out, o, r)), i && u)))) ||
      (t !== "directed" &&
        typeof s.undirected != "undefined" &&
        ((u = a(i, s.undirected, o, r)), i && u))
    )
      return u;
  }
  function Dn(i, t, e, n, s) {
    let o = [];
    return (
      qe(!1, i, t, e, n, s, function (r) {
        o.push(r);
      }),
      o
    );
  }
  function An(i, t, e, n) {
    let s = pe();
    return (
      i !== "undirected" &&
        (typeof e.in != "undefined" &&
          t !== "out" &&
          n in e.in &&
          (s = ne(s, He(e.in, n))),
        typeof e.out != "undefined" &&
          t !== "in" &&
          n in e.out &&
          (t || e.key !== n) &&
          (s = ne(s, He(e.out, n)))),
      i !== "directed" &&
        typeof e.undirected != "undefined" &&
        n in e.undirected &&
        (s = ne(s, He(e.undirected, n))),
      s
    );
  }
  function Ln(i, t) {
    let { name: e, type: n, direction: s } = t;
    i.prototype[e] = function (o, r) {
      if (n !== "mixed" && this.type !== "mixed" && n !== this.type) return [];
      if (!arguments.length) return _n(this, n);
      if (arguments.length === 1) {
        o = "" + o;
        let a = this._nodes.get(o);
        if (typeof a == "undefined")
          throw new p(
            `Graph.${e}: could not find the "${o}" node in the graph.`,
          );
        return Gn(this.multi, n === "mixed" ? this.type : n, s, a);
      }
      if (arguments.length === 2) {
        ((o = "" + o), (r = "" + r));
        let a = this._nodes.get(o);
        if (!a)
          throw new p(
            `Graph.${e}:  could not find the "${o}" source node in the graph.`,
          );
        if (!this._nodes.has(r))
          throw new p(
            `Graph.${e}:  could not find the "${r}" target node in the graph.`,
          );
        return Dn(n, this.multi, s, a, r);
      }
      throw new g(
        `Graph.${e}: too many arguments (expecting 0, 1 or 2 and got ${arguments.length}).`,
      );
    };
  }
  function Sn(i, t) {
    let { name: e, type: n, direction: s } = t,
      o = "forEach" + e[0].toUpperCase() + e.slice(1, -1);
    i.prototype[o] = function (h, f, c) {
      if (!(n !== "mixed" && this.type !== "mixed" && n !== this.type)) {
        if (arguments.length === 1) return ((c = h), wt(!1, this, n, c));
        if (arguments.length === 2) {
          ((h = "" + h), (c = f));
          let d = this._nodes.get(h);
          if (typeof d == "undefined")
            throw new p(
              `Graph.${o}: could not find the "${h}" node in the graph.`,
            );
          return Be(!1, this.multi, n === "mixed" ? this.type : n, s, d, c);
        }
        if (arguments.length === 3) {
          ((h = "" + h), (f = "" + f));
          let d = this._nodes.get(h);
          if (!d)
            throw new p(
              `Graph.${o}:  could not find the "${h}" source node in the graph.`,
            );
          if (!this._nodes.has(f))
            throw new p(
              `Graph.${o}:  could not find the "${f}" target node in the graph.`,
            );
          return qe(!1, n, this.multi, s, d, f, c);
        }
        throw new g(
          `Graph.${o}: too many arguments (expecting 1, 2 or 3 and got ${arguments.length}).`,
        );
      }
    };
    let r = "map" + e[0].toUpperCase() + e.slice(1);
    i.prototype[r] = function () {
      let h = Array.prototype.slice.call(arguments),
        f = h.pop(),
        c;
      if (h.length === 0) {
        let d = 0;
        (n !== "directed" && (d += this.undirectedSize),
          n !== "undirected" && (d += this.directedSize),
          (c = new Array(d)));
        let y = 0;
        h.push((E, C, k, D, I, G, _) => {
          c[y++] = f(E, C, k, D, I, G, _);
        });
      } else
        ((c = []),
          h.push((d, y, E, C, k, D, I) => {
            c.push(f(d, y, E, C, k, D, I));
          }));
      return (this[o].apply(this, h), c);
    };
    let a = "filter" + e[0].toUpperCase() + e.slice(1);
    i.prototype[a] = function () {
      let h = Array.prototype.slice.call(arguments),
        f = h.pop(),
        c = [];
      return (
        h.push((d, y, E, C, k, D, I) => {
          f(d, y, E, C, k, D, I) && c.push(d);
        }),
        this[o].apply(this, h),
        c
      );
    };
    let u = "reduce" + e[0].toUpperCase() + e.slice(1);
    i.prototype[u] = function () {
      let h = Array.prototype.slice.call(arguments);
      if (h.length < 2 || h.length > 4)
        throw new g(
          `Graph.${u}: invalid number of arguments (expecting 2, 3 or 4 and got ${h.length}).`,
        );
      if (
        typeof h[h.length - 1] == "function" &&
        typeof h[h.length - 2] != "function"
      )
        throw new g(
          `Graph.${u}: missing initial value. You must provide it because the callback takes more than one argument and we cannot infer the initial value from the first iteration, as you could with a simple array.`,
        );
      let f, c;
      h.length === 2
        ? ((f = h[0]), (c = h[1]), (h = []))
        : h.length === 3
          ? ((f = h[1]), (c = h[2]), (h = [h[0]]))
          : h.length === 4 && ((f = h[2]), (c = h[3]), (h = [h[0], h[1]]));
      let d = c;
      return (
        h.push((y, E, C, k, D, I, G) => {
          d = f(d, y, E, C, k, D, I, G);
        }),
        this[o].apply(this, h),
        d
      );
    };
  }
  function On(i, t) {
    let { name: e, type: n, direction: s } = t,
      o = "find" + e[0].toUpperCase() + e.slice(1, -1);
    i.prototype[o] = function (u, h, f) {
      if (n !== "mixed" && this.type !== "mixed" && n !== this.type) return !1;
      if (arguments.length === 1) return ((f = u), wt(!0, this, n, f));
      if (arguments.length === 2) {
        ((u = "" + u), (f = h));
        let c = this._nodes.get(u);
        if (typeof c == "undefined")
          throw new p(
            `Graph.${o}: could not find the "${u}" node in the graph.`,
          );
        return Be(!0, this.multi, n === "mixed" ? this.type : n, s, c, f);
      }
      if (arguments.length === 3) {
        ((u = "" + u), (h = "" + h));
        let c = this._nodes.get(u);
        if (!c)
          throw new p(
            `Graph.${o}:  could not find the "${u}" source node in the graph.`,
          );
        if (!this._nodes.has(h))
          throw new p(
            `Graph.${o}:  could not find the "${h}" target node in the graph.`,
          );
        return qe(!0, n, this.multi, s, c, h, f);
      }
      throw new g(
        `Graph.${o}: too many arguments (expecting 1, 2 or 3 and got ${arguments.length}).`,
      );
    };
    let r = "some" + e[0].toUpperCase() + e.slice(1, -1);
    i.prototype[r] = function () {
      let u = Array.prototype.slice.call(arguments),
        h = u.pop();
      return (
        u.push((c, d, y, E, C, k, D) => h(c, d, y, E, C, k, D)),
        !!this[o].apply(this, u)
      );
    };
    let a = "every" + e[0].toUpperCase() + e.slice(1, -1);
    i.prototype[a] = function () {
      let u = Array.prototype.slice.call(arguments),
        h = u.pop();
      return (
        u.push((c, d, y, E, C, k, D) => !h(c, d, y, E, C, k, D)),
        !this[o].apply(this, u)
      );
    };
  }
  function Un(i, t) {
    let { name: e, type: n, direction: s } = t,
      o = e.slice(0, -1) + "Entries";
    i.prototype[o] = function (r, a) {
      if (n !== "mixed" && this.type !== "mixed" && n !== this.type)
        return pe();
      if (!arguments.length) return $n(this, n);
      if (arguments.length === 1) {
        r = "" + r;
        let u = this._nodes.get(r);
        if (!u)
          throw new p(
            `Graph.${o}: could not find the "${r}" node in the graph.`,
          );
        return kn(n, s, u);
      }
      if (arguments.length === 2) {
        ((r = "" + r), (a = "" + a));
        let u = this._nodes.get(r);
        if (!u)
          throw new p(
            `Graph.${o}:  could not find the "${r}" source node in the graph.`,
          );
        if (!this._nodes.has(a))
          throw new p(
            `Graph.${o}:  could not find the "${a}" target node in the graph.`,
          );
        return An(n, s, u, a);
      }
      throw new g(
        `Graph.${o}: too many arguments (expecting 0, 1 or 2 and got ${arguments.length}).`,
      );
    };
  }
  function Cn(i) {
    wn.forEach((t) => {
      (Ln(i, t), Sn(i, t), On(i, t), Un(i, t));
    });
  }
  var In = [
    { name: "neighbors", type: "mixed" },
    { name: "inNeighbors", type: "directed", direction: "in" },
    { name: "outNeighbors", type: "directed", direction: "out" },
    { name: "inboundNeighbors", type: "mixed", direction: "in" },
    { name: "outboundNeighbors", type: "mixed", direction: "out" },
    { name: "directedNeighbors", type: "directed" },
    { name: "undirectedNeighbors", type: "undirected" },
  ];
  function ze() {
    ((this.A = null), (this.B = null));
  }
  ze.prototype.wrap = function (i) {
    this.A === null ? (this.A = i) : this.B === null && (this.B = i);
  };
  ze.prototype.has = function (i) {
    return (this.A !== null && i in this.A) || (this.B !== null && i in this.B);
  };
  function be(i, t, e, n, s) {
    for (let o in n) {
      let r = n[o],
        a = r.source,
        u = r.target,
        h = a === e ? u : a;
      if (t && t.has(h.key)) continue;
      let f = s(h.key, h.attributes);
      if (i && f) return h.key;
    }
  }
  function Ve(i, t, e, n, s) {
    if (t !== "mixed") {
      if (t === "undirected") return be(i, null, n, n.undirected, s);
      if (typeof e == "string") return be(i, null, n, n[e], s);
    }
    let o = new ze(),
      r;
    if (t !== "undirected") {
      if (e !== "out") {
        if (((r = be(i, null, n, n.in, s)), i && r)) return r;
        o.wrap(n.in);
      }
      if (e !== "in") {
        if (((r = be(i, o, n, n.out, s)), i && r)) return r;
        o.wrap(n.out);
      }
    }
    if (t !== "directed" && ((r = be(i, o, n, n.undirected, s)), i && r))
      return r;
  }
  function Rn(i, t, e) {
    if (i !== "mixed") {
      if (i === "undirected") return Object.keys(e.undirected);
      if (typeof t == "string") return Object.keys(e[t]);
    }
    let n = [];
    return (
      Ve(!1, i, t, e, function (s) {
        n.push(s);
      }),
      n
    );
  }
  function me(i, t, e) {
    let n = Object.keys(e),
      s = n.length,
      o = 0;
    return {
      [Symbol.iterator]() {
        return this;
      },
      next() {
        let r = null;
        do {
          if (o >= s) return (i && i.wrap(e), { done: !0 });
          let a = e[n[o++]],
            u = a.source,
            h = a.target;
          if (((r = u === t ? h : u), i && i.has(r.key))) {
            r = null;
            continue;
          }
        } while (r === null);
        return {
          done: !1,
          value: { neighbor: r.key, attributes: r.attributes },
        };
      },
    };
  }
  function jn(i, t, e) {
    if (i !== "mixed") {
      if (i === "undirected") return me(null, e, e.undirected);
      if (typeof t == "string") return me(null, e, e[t]);
    }
    let n = pe(),
      s = new ze();
    return (
      i !== "undirected" &&
        (t !== "out" && (n = ne(n, me(s, e, e.in))),
        t !== "in" && (n = ne(n, me(s, e, e.out)))),
      i !== "directed" && (n = ne(n, me(s, e, e.undirected))),
      n
    );
  }
  function Tn(i, t) {
    let { name: e, type: n, direction: s } = t;
    i.prototype[e] = function (o) {
      if (n !== "mixed" && this.type !== "mixed" && n !== this.type) return [];
      o = "" + o;
      let r = this._nodes.get(o);
      if (typeof r == "undefined")
        throw new p(`Graph.${e}: could not find the "${o}" node in the graph.`);
      return Rn(n === "mixed" ? this.type : n, s, r);
    };
  }
  function zn(i, t) {
    let { name: e, type: n, direction: s } = t,
      o = "forEach" + e[0].toUpperCase() + e.slice(1, -1);
    i.prototype[o] = function (h, f) {
      if (n !== "mixed" && this.type !== "mixed" && n !== this.type) return;
      h = "" + h;
      let c = this._nodes.get(h);
      if (typeof c == "undefined")
        throw new p(`Graph.${o}: could not find the "${h}" node in the graph.`);
      Ve(!1, n === "mixed" ? this.type : n, s, c, f);
    };
    let r = "map" + e[0].toUpperCase() + e.slice(1);
    i.prototype[r] = function (h, f) {
      let c = [];
      return (
        this[o](h, (d, y) => {
          c.push(f(d, y));
        }),
        c
      );
    };
    let a = "filter" + e[0].toUpperCase() + e.slice(1);
    i.prototype[a] = function (h, f) {
      let c = [];
      return (
        this[o](h, (d, y) => {
          f(d, y) && c.push(d);
        }),
        c
      );
    };
    let u = "reduce" + e[0].toUpperCase() + e.slice(1);
    i.prototype[u] = function (h, f, c) {
      if (arguments.length < 3)
        throw new g(
          `Graph.${u}: missing initial value. You must provide it because the callback takes more than one argument and we cannot infer the initial value from the first iteration, as you could with a simple array.`,
        );
      let d = c;
      return (
        this[o](h, (y, E) => {
          d = f(d, y, E);
        }),
        d
      );
    };
  }
  function Pn(i, t) {
    let { name: e, type: n, direction: s } = t,
      o = e[0].toUpperCase() + e.slice(1, -1),
      r = "find" + o;
    i.prototype[r] = function (h, f) {
      if (n !== "mixed" && this.type !== "mixed" && n !== this.type) return;
      h = "" + h;
      let c = this._nodes.get(h);
      if (typeof c == "undefined")
        throw new p(`Graph.${r}: could not find the "${h}" node in the graph.`);
      return Ve(!0, n === "mixed" ? this.type : n, s, c, f);
    };
    let a = "some" + o;
    i.prototype[a] = function (h, f) {
      return !!this[r](h, f);
    };
    let u = "every" + o;
    i.prototype[u] = function (h, f) {
      return !this[r](h, (d, y) => !f(d, y));
    };
  }
  function Wn(i, t) {
    let { name: e, type: n, direction: s } = t,
      o = e.slice(0, -1) + "Entries";
    i.prototype[o] = function (r) {
      if (n !== "mixed" && this.type !== "mixed" && n !== this.type)
        return pe();
      r = "" + r;
      let a = this._nodes.get(r);
      if (typeof a == "undefined")
        throw new p(`Graph.${o}: could not find the "${r}" node in the graph.`);
      return jn(n === "mixed" ? this.type : n, s, a);
    };
  }
  function xn(i) {
    In.forEach((t) => {
      (Tn(i, t), zn(i, t), Pn(i, t), Wn(i, t));
    });
  }
  function Ue(i, t, e, n, s) {
    let o = n._nodes.values(),
      r = n.type,
      a,
      u,
      h,
      f,
      c,
      d,
      y;
    for (; (a = o.next()), a.done !== !0;) {
      let E = !1;
      if (((u = a.value), r !== "undirected")) {
        f = u.out;
        for (h in f) {
          c = f[h];
          do {
            if (
              ((d = c.target),
              (E = !0),
              (y = s(
                u.key,
                d.key,
                u.attributes,
                d.attributes,
                c.key,
                c.attributes,
                c.undirected,
              )),
              i && y)
            )
              return c;
            c = c.next;
          } while (c);
        }
      }
      if (r !== "directed") {
        f = u.undirected;
        for (h in f)
          if (!(t && u.key > h)) {
            c = f[h];
            do {
              if (
                ((d = c.target),
                d.key !== h && (d = c.source),
                (E = !0),
                (y = s(
                  u.key,
                  d.key,
                  u.attributes,
                  d.attributes,
                  c.key,
                  c.attributes,
                  c.undirected,
                )),
                i && y)
              )
                return c;
              c = c.next;
            } while (c);
          }
      }
      if (
        e &&
        !E &&
        ((y = s(u.key, null, u.attributes, null, null, null, null)), i && y)
      )
        return null;
    }
  }
  function Kn(i, t) {
    let e = { key: i };
    return (dt(t.attributes) || (e.attributes = P({}, t.attributes)), e);
  }
  function Fn(i, t, e) {
    let n = { key: t, source: e.source.key, target: e.target.key };
    return (
      dt(e.attributes) || (n.attributes = P({}, e.attributes)),
      i === "mixed" && e.undirected && (n.undirected = !0),
      n
    );
  }
  function Hn(i) {
    if (!K(i))
      throw new g(
        'Graph.import: invalid serialized node. A serialized node should be a plain object with at least a "key" property.',
      );
    if (!("key" in i))
      throw new g("Graph.import: serialized node is missing its key.");
    if ("attributes" in i && (!K(i.attributes) || i.attributes === null))
      throw new g(
        "Graph.import: invalid attributes. Attributes should be a plain object, null or omitted.",
      );
  }
  function Bn(i) {
    if (!K(i))
      throw new g(
        'Graph.import: invalid serialized edge. A serialized edge should be a plain object with at least a "source" & "target" property.',
      );
    if (!("source" in i))
      throw new g("Graph.import: serialized edge is missing its source.");
    if (!("target" in i))
      throw new g("Graph.import: serialized edge is missing its target.");
    if ("attributes" in i && (!K(i.attributes) || i.attributes === null))
      throw new g(
        "Graph.import: invalid attributes. Attributes should be a plain object, null or omitted.",
      );
    if ("undirected" in i && typeof i.undirected != "boolean")
      throw new g(
        "Graph.import: invalid undirectedness information. Undirected should be boolean or omitted.",
      );
  }
  var qn = Vt(),
    Vn = new Set(["directed", "undirected", "mixed"]),
    at = new Set(["domain", "_events", "_eventsCount", "_maxListeners"]),
    Nn = [
      { name: (i) => `${i}Edge`, generateKey: !0 },
      { name: (i) => `${i}DirectedEdge`, generateKey: !0, type: "directed" },
      {
        name: (i) => `${i}UndirectedEdge`,
        generateKey: !0,
        type: "undirected",
      },
      { name: (i) => `${i}EdgeWithKey` },
      { name: (i) => `${i}DirectedEdgeWithKey`, type: "directed" },
      { name: (i) => `${i}UndirectedEdgeWithKey`, type: "undirected" },
    ],
    Yn = { allowSelfLoops: !0, multi: !1, type: "mixed" };
  function Zn(i, t, e) {
    if (e && !K(e))
      throw new g(
        `Graph.addNode: invalid attributes. Expecting an object but got "${e}"`,
      );
    if (((t = "" + t), (e = e || {}), i._nodes.has(t)))
      throw new v(`Graph.addNode: the "${t}" node already exist in the graph.`);
    let n = new i.NodeDataClass(t, e);
    return (
      i._nodes.set(t, n),
      i.emit("nodeAdded", { key: t, attributes: e }),
      n
    );
  }
  function ut(i, t, e) {
    let n = new i.NodeDataClass(t, e);
    return (
      i._nodes.set(t, n),
      i.emit("nodeAdded", { key: t, attributes: e }),
      n
    );
  }
  function bt(i, t, e, n, s, o, r, a) {
    if (!n && i.type === "undirected")
      throw new v(
        `Graph.${t}: you cannot add a directed edge to an undirected graph. Use the #.addEdge or #.addUndirectedEdge instead.`,
      );
    if (n && i.type === "directed")
      throw new v(
        `Graph.${t}: you cannot add an undirected edge to a directed graph. Use the #.addEdge or #.addDirectedEdge instead.`,
      );
    if (a && !K(a))
      throw new g(
        `Graph.${t}: invalid attributes. Expecting an object but got "${a}"`,
      );
    if (
      ((o = "" + o), (r = "" + r), (a = a || {}), !i.allowSelfLoops && o === r)
    )
      throw new v(
        `Graph.${t}: source & target are the same ("${o}"), thus creating a loop explicitly forbidden by this graph 'allowSelfLoops' option set to false.`,
      );
    let u = i._nodes.get(o),
      h = i._nodes.get(r);
    if (!u) throw new p(`Graph.${t}: source node "${o}" not found.`);
    if (!h) throw new p(`Graph.${t}: target node "${r}" not found.`);
    let f = { key: null, undirected: n, source: o, target: r, attributes: a };
    if (e) s = i._edgeKeyGenerator();
    else if (((s = "" + s), i._edges.has(s)))
      throw new v(`Graph.${t}: the "${s}" edge already exists in the graph.`);
    if (
      !i.multi &&
      (n
        ? typeof u.undirected[r] != "undefined"
        : typeof u.out[r] != "undefined")
    )
      throw new v(
        `Graph.${t}: an edge linking "${o}" to "${r}" already exists. If you really want to add multiple edges linking those nodes, you should create a multi graph by using the 'multi' option.`,
      );
    let c = new ge(n, s, u, h, a);
    i._edges.set(s, c);
    let d = o === r;
    return (
      n
        ? (u.undirectedDegree++,
          h.undirectedDegree++,
          d && (u.undirectedLoops++, i._undirectedSelfLoopCount++))
        : (u.outDegree++,
          h.inDegree++,
          d && (u.directedLoops++, i._directedSelfLoopCount++)),
      i.multi ? c.attachMulti() : c.attach(),
      n ? i._undirectedSize++ : i._directedSize++,
      (f.key = s),
      i.emit("edgeAdded", f),
      s
    );
  }
  function Jn(i, t, e, n, s, o, r, a, u) {
    if (!n && i.type === "undirected")
      throw new v(
        `Graph.${t}: you cannot merge/update a directed edge to an undirected graph. Use the #.mergeEdge/#.updateEdge or #.addUndirectedEdge instead.`,
      );
    if (n && i.type === "directed")
      throw new v(
        `Graph.${t}: you cannot merge/update an undirected edge to a directed graph. Use the #.mergeEdge/#.updateEdge or #.addDirectedEdge instead.`,
      );
    if (a) {
      if (u) {
        if (typeof a != "function")
          throw new g(
            `Graph.${t}: invalid updater function. Expecting a function but got "${a}"`,
          );
      } else if (!K(a))
        throw new g(
          `Graph.${t}: invalid attributes. Expecting an object but got "${a}"`,
        );
    }
    ((o = "" + o), (r = "" + r));
    let h;
    if ((u && ((h = a), (a = void 0)), !i.allowSelfLoops && o === r))
      throw new v(
        `Graph.${t}: source & target are the same ("${o}"), thus creating a loop explicitly forbidden by this graph 'allowSelfLoops' option set to false.`,
      );
    let f = i._nodes.get(o),
      c = i._nodes.get(r),
      d,
      y;
    if (!e && ((d = i._edges.get(s)), d)) {
      if (
        (d.source.key !== o || d.target.key !== r) &&
        (!n || d.source.key !== r || d.target.key !== o)
      )
        throw new v(
          `Graph.${t}: inconsistency detected when attempting to merge the "${s}" edge with "${o}" source & "${r}" target vs. ("${d.source.key}", "${d.target.key}").`,
        );
      y = d;
    }
    if ((!y && !i.multi && f && (y = n ? f.undirected[r] : f.out[r]), y)) {
      let I = [y.key, !1, !1, !1];
      if (u ? !h : !a) return I;
      if (u) {
        let G = y.attributes;
        ((y.attributes = h(G)),
          i.emit("edgeAttributesUpdated", {
            type: "replace",
            key: y.key,
            attributes: y.attributes,
          }));
      } else
        (P(y.attributes, a),
          i.emit("edgeAttributesUpdated", {
            type: "merge",
            key: y.key,
            attributes: y.attributes,
            data: a,
          }));
      return I;
    }
    ((a = a || {}), u && h && (a = h(a)));
    let E = { key: null, undirected: n, source: o, target: r, attributes: a };
    if (e) s = i._edgeKeyGenerator();
    else if (((s = "" + s), i._edges.has(s)))
      throw new v(`Graph.${t}: the "${s}" edge already exists in the graph.`);
    let C = !1,
      k = !1;
    (f || ((f = ut(i, o, {})), (C = !0), o === r && ((c = f), (k = !0))),
      c || ((c = ut(i, r, {})), (k = !0)),
      (d = new ge(n, s, f, c, a)),
      i._edges.set(s, d));
    let D = o === r;
    return (
      n
        ? (f.undirectedDegree++,
          c.undirectedDegree++,
          D && (f.undirectedLoops++, i._undirectedSelfLoopCount++))
        : (f.outDegree++,
          c.inDegree++,
          D && (f.directedLoops++, i._directedSelfLoopCount++)),
      i.multi ? d.attachMulti() : d.attach(),
      n ? i._undirectedSize++ : i._directedSize++,
      (E.key = s),
      i.emit("edgeAdded", E),
      [s, !0, C, k]
    );
  }
  function le(i, t) {
    i._edges.delete(t.key);
    let { source: e, target: n, attributes: s } = t,
      o = t.undirected,
      r = e === n;
    (o
      ? (e.undirectedDegree--,
        n.undirectedDegree--,
        r && (e.undirectedLoops--, i._undirectedSelfLoopCount--))
      : (e.outDegree--,
        n.inDegree--,
        r && (e.directedLoops--, i._directedSelfLoopCount--)),
      i.multi ? t.detachMulti() : t.detach(),
      o ? i._undirectedSize-- : i._directedSize--,
      i.emit("edgeDropped", {
        key: t.key,
        attributes: s,
        source: e.key,
        target: n.key,
        undirected: o,
      }));
  }
  var U = class i extends ht.EventEmitter {
    constructor(t) {
      if ((super(), (t = P({}, Yn, t)), typeof t.multi != "boolean"))
        throw new g(
          `Graph.constructor: invalid 'multi' option. Expecting a boolean but got "${t.multi}".`,
        );
      if (!Vn.has(t.type))
        throw new g(
          `Graph.constructor: invalid 'type' option. Should be one of "mixed", "directed" or "undirected" but got "${t.type}".`,
        );
      if (typeof t.allowSelfLoops != "boolean")
        throw new g(
          `Graph.constructor: invalid 'allowSelfLoops' option. Expecting a boolean but got "${t.allowSelfLoops}".`,
        );
      let e = t.type === "mixed" ? ct : t.type === "directed" ? ft : lt;
      N(this, "NodeDataClass", e);
      let n = "geid_" + qn() + "_",
        s = 0,
        o = () => {
          let r;
          do r = n + s++;
          while (this._edges.has(r));
          return r;
        };
      (N(this, "_attributes", {}),
        N(this, "_nodes", new Map()),
        N(this, "_edges", new Map()),
        N(this, "_directedSize", 0),
        N(this, "_undirectedSize", 0),
        N(this, "_directedSelfLoopCount", 0),
        N(this, "_undirectedSelfLoopCount", 0),
        N(this, "_edgeKeyGenerator", o),
        N(this, "_options", t),
        at.forEach((r) => N(this, r, this[r])),
        Q(this, "order", () => this._nodes.size),
        Q(this, "size", () => this._edges.size),
        Q(this, "directedSize", () => this._directedSize),
        Q(this, "undirectedSize", () => this._undirectedSize),
        Q(
          this,
          "selfLoopCount",
          () => this._directedSelfLoopCount + this._undirectedSelfLoopCount,
        ),
        Q(this, "directedSelfLoopCount", () => this._directedSelfLoopCount),
        Q(this, "undirectedSelfLoopCount", () => this._undirectedSelfLoopCount),
        Q(this, "multi", this._options.multi),
        Q(this, "type", this._options.type),
        Q(this, "allowSelfLoops", this._options.allowSelfLoops),
        Q(this, "implementation", () => "graphology"));
    }
    _resetInstanceCounters() {
      ((this._directedSize = 0),
        (this._undirectedSize = 0),
        (this._directedSelfLoopCount = 0),
        (this._undirectedSelfLoopCount = 0));
    }
    hasNode(t) {
      return this._nodes.has("" + t);
    }
    hasDirectedEdge(t, e) {
      if (this.type === "undirected") return !1;
      if (arguments.length === 1) {
        let n = "" + t,
          s = this._edges.get(n);
        return !!s && !s.undirected;
      } else if (arguments.length === 2) {
        ((t = "" + t), (e = "" + e));
        let n = this._nodes.get(t);
        return n ? n.out.hasOwnProperty(e) : !1;
      }
      throw new g(
        `Graph.hasDirectedEdge: invalid arity (${arguments.length}, instead of 1 or 2). You can either ask for an edge id or for the existence of an edge between a source & a target.`,
      );
    }
    hasUndirectedEdge(t, e) {
      if (this.type === "directed") return !1;
      if (arguments.length === 1) {
        let n = "" + t,
          s = this._edges.get(n);
        return !!s && s.undirected;
      } else if (arguments.length === 2) {
        ((t = "" + t), (e = "" + e));
        let n = this._nodes.get(t);
        return n ? n.undirected.hasOwnProperty(e) : !1;
      }
      throw new g(
        `Graph.hasDirectedEdge: invalid arity (${arguments.length}, instead of 1 or 2). You can either ask for an edge id or for the existence of an edge between a source & a target.`,
      );
    }
    hasEdge(t, e) {
      if (arguments.length === 1) {
        let n = "" + t;
        return this._edges.has(n);
      } else if (arguments.length === 2) {
        ((t = "" + t), (e = "" + e));
        let n = this._nodes.get(t);
        return n
          ? (typeof n.out != "undefined" && n.out.hasOwnProperty(e)) ||
              (typeof n.undirected != "undefined" &&
                n.undirected.hasOwnProperty(e))
          : !1;
      }
      throw new g(
        `Graph.hasEdge: invalid arity (${arguments.length}, instead of 1 or 2). You can either ask for an edge id or for the existence of an edge between a source & a target.`,
      );
    }
    directedEdge(t, e) {
      if (this.type === "undirected") return;
      if (((t = "" + t), (e = "" + e), this.multi))
        throw new v(
          "Graph.directedEdge: this method is irrelevant with multigraphs since there might be multiple edges between source & target. See #.directedEdges instead.",
        );
      let n = this._nodes.get(t);
      if (!n)
        throw new p(
          `Graph.directedEdge: could not find the "${t}" source node in the graph.`,
        );
      if (!this._nodes.has(e))
        throw new p(
          `Graph.directedEdge: could not find the "${e}" target node in the graph.`,
        );
      let s = (n.out && n.out[e]) || void 0;
      if (s) return s.key;
    }
    undirectedEdge(t, e) {
      if (this.type === "directed") return;
      if (((t = "" + t), (e = "" + e), this.multi))
        throw new v(
          "Graph.undirectedEdge: this method is irrelevant with multigraphs since there might be multiple edges between source & target. See #.undirectedEdges instead.",
        );
      let n = this._nodes.get(t);
      if (!n)
        throw new p(
          `Graph.undirectedEdge: could not find the "${t}" source node in the graph.`,
        );
      if (!this._nodes.has(e))
        throw new p(
          `Graph.undirectedEdge: could not find the "${e}" target node in the graph.`,
        );
      let s = (n.undirected && n.undirected[e]) || void 0;
      if (s) return s.key;
    }
    edge(t, e) {
      if (this.multi)
        throw new v(
          "Graph.edge: this method is irrelevant with multigraphs since there might be multiple edges between source & target. See #.edges instead.",
        );
      ((t = "" + t), (e = "" + e));
      let n = this._nodes.get(t);
      if (!n)
        throw new p(
          `Graph.edge: could not find the "${t}" source node in the graph.`,
        );
      if (!this._nodes.has(e))
        throw new p(
          `Graph.edge: could not find the "${e}" target node in the graph.`,
        );
      let s =
        (n.out && n.out[e]) || (n.undirected && n.undirected[e]) || void 0;
      if (s) return s.key;
    }
    areDirectedNeighbors(t, e) {
      ((t = "" + t), (e = "" + e));
      let n = this._nodes.get(t);
      if (!n)
        throw new p(
          `Graph.areDirectedNeighbors: could not find the "${t}" node in the graph.`,
        );
      return this.type === "undirected" ? !1 : e in n.in || e in n.out;
    }
    areOutNeighbors(t, e) {
      ((t = "" + t), (e = "" + e));
      let n = this._nodes.get(t);
      if (!n)
        throw new p(
          `Graph.areOutNeighbors: could not find the "${t}" node in the graph.`,
        );
      return this.type === "undirected" ? !1 : e in n.out;
    }
    areInNeighbors(t, e) {
      ((t = "" + t), (e = "" + e));
      let n = this._nodes.get(t);
      if (!n)
        throw new p(
          `Graph.areInNeighbors: could not find the "${t}" node in the graph.`,
        );
      return this.type === "undirected" ? !1 : e in n.in;
    }
    areUndirectedNeighbors(t, e) {
      ((t = "" + t), (e = "" + e));
      let n = this._nodes.get(t);
      if (!n)
        throw new p(
          `Graph.areUndirectedNeighbors: could not find the "${t}" node in the graph.`,
        );
      return this.type === "directed" ? !1 : e in n.undirected;
    }
    areNeighbors(t, e) {
      ((t = "" + t), (e = "" + e));
      let n = this._nodes.get(t);
      if (!n)
        throw new p(
          `Graph.areNeighbors: could not find the "${t}" node in the graph.`,
        );
      return (
        (this.type !== "undirected" && (e in n.in || e in n.out)) ||
        (this.type !== "directed" && e in n.undirected)
      );
    }
    areInboundNeighbors(t, e) {
      ((t = "" + t), (e = "" + e));
      let n = this._nodes.get(t);
      if (!n)
        throw new p(
          `Graph.areInboundNeighbors: could not find the "${t}" node in the graph.`,
        );
      return (
        (this.type !== "undirected" && e in n.in) ||
        (this.type !== "directed" && e in n.undirected)
      );
    }
    areOutboundNeighbors(t, e) {
      ((t = "" + t), (e = "" + e));
      let n = this._nodes.get(t);
      if (!n)
        throw new p(
          `Graph.areOutboundNeighbors: could not find the "${t}" node in the graph.`,
        );
      return (
        (this.type !== "undirected" && e in n.out) ||
        (this.type !== "directed" && e in n.undirected)
      );
    }
    inDegree(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.inDegree: could not find the "${t}" node in the graph.`,
        );
      return this.type === "undirected" ? 0 : e.inDegree;
    }
    outDegree(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.outDegree: could not find the "${t}" node in the graph.`,
        );
      return this.type === "undirected" ? 0 : e.outDegree;
    }
    directedDegree(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.directedDegree: could not find the "${t}" node in the graph.`,
        );
      return this.type === "undirected" ? 0 : e.inDegree + e.outDegree;
    }
    undirectedDegree(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.undirectedDegree: could not find the "${t}" node in the graph.`,
        );
      return this.type === "directed" ? 0 : e.undirectedDegree;
    }
    inboundDegree(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.inboundDegree: could not find the "${t}" node in the graph.`,
        );
      let n = 0;
      return (
        this.type !== "directed" && (n += e.undirectedDegree),
        this.type !== "undirected" && (n += e.inDegree),
        n
      );
    }
    outboundDegree(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.outboundDegree: could not find the "${t}" node in the graph.`,
        );
      let n = 0;
      return (
        this.type !== "directed" && (n += e.undirectedDegree),
        this.type !== "undirected" && (n += e.outDegree),
        n
      );
    }
    degree(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.degree: could not find the "${t}" node in the graph.`,
        );
      let n = 0;
      return (
        this.type !== "directed" && (n += e.undirectedDegree),
        this.type !== "undirected" && (n += e.inDegree + e.outDegree),
        n
      );
    }
    inDegreeWithoutSelfLoops(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.inDegreeWithoutSelfLoops: could not find the "${t}" node in the graph.`,
        );
      return this.type === "undirected" ? 0 : e.inDegree - e.directedLoops;
    }
    outDegreeWithoutSelfLoops(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.outDegreeWithoutSelfLoops: could not find the "${t}" node in the graph.`,
        );
      return this.type === "undirected" ? 0 : e.outDegree - e.directedLoops;
    }
    directedDegreeWithoutSelfLoops(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.directedDegreeWithoutSelfLoops: could not find the "${t}" node in the graph.`,
        );
      return this.type === "undirected"
        ? 0
        : e.inDegree + e.outDegree - e.directedLoops * 2;
    }
    undirectedDegreeWithoutSelfLoops(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.undirectedDegreeWithoutSelfLoops: could not find the "${t}" node in the graph.`,
        );
      return this.type === "directed"
        ? 0
        : e.undirectedDegree - e.undirectedLoops * 2;
    }
    inboundDegreeWithoutSelfLoops(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.inboundDegreeWithoutSelfLoops: could not find the "${t}" node in the graph.`,
        );
      let n = 0,
        s = 0;
      return (
        this.type !== "directed" &&
          ((n += e.undirectedDegree), (s += e.undirectedLoops * 2)),
        this.type !== "undirected" &&
          ((n += e.inDegree), (s += e.directedLoops)),
        n - s
      );
    }
    outboundDegreeWithoutSelfLoops(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.outboundDegreeWithoutSelfLoops: could not find the "${t}" node in the graph.`,
        );
      let n = 0,
        s = 0;
      return (
        this.type !== "directed" &&
          ((n += e.undirectedDegree), (s += e.undirectedLoops * 2)),
        this.type !== "undirected" &&
          ((n += e.outDegree), (s += e.directedLoops)),
        n - s
      );
    }
    degreeWithoutSelfLoops(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.degreeWithoutSelfLoops: could not find the "${t}" node in the graph.`,
        );
      let n = 0,
        s = 0;
      return (
        this.type !== "directed" &&
          ((n += e.undirectedDegree), (s += e.undirectedLoops * 2)),
        this.type !== "undirected" &&
          ((n += e.inDegree + e.outDegree), (s += e.directedLoops * 2)),
        n - s
      );
    }
    source(t) {
      t = "" + t;
      let e = this._edges.get(t);
      if (!e)
        throw new p(
          `Graph.source: could not find the "${t}" edge in the graph.`,
        );
      return e.source.key;
    }
    target(t) {
      t = "" + t;
      let e = this._edges.get(t);
      if (!e)
        throw new p(
          `Graph.target: could not find the "${t}" edge in the graph.`,
        );
      return e.target.key;
    }
    extremities(t) {
      t = "" + t;
      let e = this._edges.get(t);
      if (!e)
        throw new p(
          `Graph.extremities: could not find the "${t}" edge in the graph.`,
        );
      return [e.source.key, e.target.key];
    }
    opposite(t, e) {
      ((t = "" + t), (e = "" + e));
      let n = this._edges.get(e);
      if (!n)
        throw new p(
          `Graph.opposite: could not find the "${e}" edge in the graph.`,
        );
      let s = n.source.key,
        o = n.target.key;
      if (t === s) return o;
      if (t === o) return s;
      throw new p(
        `Graph.opposite: the "${t}" node is not attached to the "${e}" edge (${s}, ${o}).`,
      );
    }
    hasExtremity(t, e) {
      ((t = "" + t), (e = "" + e));
      let n = this._edges.get(t);
      if (!n)
        throw new p(
          `Graph.hasExtremity: could not find the "${t}" edge in the graph.`,
        );
      return n.source.key === e || n.target.key === e;
    }
    isUndirected(t) {
      t = "" + t;
      let e = this._edges.get(t);
      if (!e)
        throw new p(
          `Graph.isUndirected: could not find the "${t}" edge in the graph.`,
        );
      return e.undirected;
    }
    isDirected(t) {
      t = "" + t;
      let e = this._edges.get(t);
      if (!e)
        throw new p(
          `Graph.isDirected: could not find the "${t}" edge in the graph.`,
        );
      return !e.undirected;
    }
    isSelfLoop(t) {
      t = "" + t;
      let e = this._edges.get(t);
      if (!e)
        throw new p(
          `Graph.isSelfLoop: could not find the "${t}" edge in the graph.`,
        );
      return e.source === e.target;
    }
    addNode(t, e) {
      return Zn(this, t, e).key;
    }
    mergeNode(t, e) {
      if (e && !K(e))
        throw new g(
          `Graph.mergeNode: invalid attributes. Expecting an object but got "${e}"`,
        );
      ((t = "" + t), (e = e || {}));
      let n = this._nodes.get(t);
      return n
        ? (e &&
            (P(n.attributes, e),
            this.emit("nodeAttributesUpdated", {
              type: "merge",
              key: t,
              attributes: n.attributes,
              data: e,
            })),
          [t, !1])
        : ((n = new this.NodeDataClass(t, e)),
          this._nodes.set(t, n),
          this.emit("nodeAdded", { key: t, attributes: e }),
          [t, !0]);
    }
    updateNode(t, e) {
      if (e && typeof e != "function")
        throw new g(
          `Graph.updateNode: invalid updater function. Expecting a function but got "${e}"`,
        );
      t = "" + t;
      let n = this._nodes.get(t);
      if (n) {
        if (e) {
          let o = n.attributes;
          ((n.attributes = e(o)),
            this.emit("nodeAttributesUpdated", {
              type: "replace",
              key: t,
              attributes: n.attributes,
            }));
        }
        return [t, !1];
      }
      let s = e ? e({}) : {};
      return (
        (n = new this.NodeDataClass(t, s)),
        this._nodes.set(t, n),
        this.emit("nodeAdded", { key: t, attributes: s }),
        [t, !0]
      );
    }
    dropNode(t) {
      t = "" + t;
      let e = this._nodes.get(t);
      if (!e)
        throw new p(
          `Graph.dropNode: could not find the "${t}" node in the graph.`,
        );
      let n;
      if (this.type !== "undirected") {
        for (let s in e.out) {
          n = e.out[s];
          do (le(this, n), (n = n.next));
          while (n);
        }
        for (let s in e.in) {
          n = e.in[s];
          do (le(this, n), (n = n.next));
          while (n);
        }
      }
      if (this.type !== "directed")
        for (let s in e.undirected) {
          n = e.undirected[s];
          do (le(this, n), (n = n.next));
          while (n);
        }
      (this._nodes.delete(t),
        this.emit("nodeDropped", { key: t, attributes: e.attributes }));
    }
    dropEdge(t) {
      let e;
      if (arguments.length > 1) {
        let n = "" + arguments[0],
          s = "" + arguments[1];
        if (((e = Y(this, n, s, this.type)), !e))
          throw new p(
            `Graph.dropEdge: could not find the "${n}" -> "${s}" edge in the graph.`,
          );
      } else if (((t = "" + t), (e = this._edges.get(t)), !e))
        throw new p(
          `Graph.dropEdge: could not find the "${t}" edge in the graph.`,
        );
      return (le(this, e), this);
    }
    dropDirectedEdge(t, e) {
      if (arguments.length < 2)
        throw new v(
          "Graph.dropDirectedEdge: it does not make sense to try and drop a directed edge by key. What if the edge with this key is undirected? Use #.dropEdge for this purpose instead.",
        );
      if (this.multi)
        throw new v(
          "Graph.dropDirectedEdge: cannot use a {source,target} combo when dropping an edge in a MultiGraph since we cannot infer the one you want to delete as there could be multiple ones.",
        );
      ((t = "" + t), (e = "" + e));
      let n = Y(this, t, e, "directed");
      if (!n)
        throw new p(
          `Graph.dropDirectedEdge: could not find a "${t}" -> "${e}" edge in the graph.`,
        );
      return (le(this, n), this);
    }
    dropUndirectedEdge(t, e) {
      if (arguments.length < 2)
        throw new v(
          "Graph.dropUndirectedEdge: it does not make sense to drop a directed edge by key. What if the edge with this key is undirected? Use #.dropEdge for this purpose instead.",
        );
      if (this.multi)
        throw new v(
          "Graph.dropUndirectedEdge: cannot use a {source,target} combo when dropping an edge in a MultiGraph since we cannot infer the one you want to delete as there could be multiple ones.",
        );
      let n = Y(this, t, e, "undirected");
      if (!n)
        throw new p(
          `Graph.dropUndirectedEdge: could not find a "${t}" -> "${e}" edge in the graph.`,
        );
      return (le(this, n), this);
    }
    clear() {
      (this._edges.clear(),
        this._nodes.clear(),
        this._resetInstanceCounters(),
        this.emit("cleared"));
    }
    clearEdges() {
      let t = this._nodes.values(),
        e;
      for (; (e = t.next()), e.done !== !0;) e.value.clear();
      (this._edges.clear(),
        this._resetInstanceCounters(),
        this.emit("edgesCleared"));
    }
    getAttribute(t) {
      return this._attributes[t];
    }
    getAttributes() {
      return this._attributes;
    }
    hasAttribute(t) {
      return this._attributes.hasOwnProperty(t);
    }
    setAttribute(t, e) {
      return (
        (this._attributes[t] = e),
        this.emit("attributesUpdated", {
          type: "set",
          attributes: this._attributes,
          name: t,
        }),
        this
      );
    }
    updateAttribute(t, e) {
      if (typeof e != "function")
        throw new g("Graph.updateAttribute: updater should be a function.");
      let n = this._attributes[t];
      return (
        (this._attributes[t] = e(n)),
        this.emit("attributesUpdated", {
          type: "set",
          attributes: this._attributes,
          name: t,
        }),
        this
      );
    }
    removeAttribute(t) {
      return (
        delete this._attributes[t],
        this.emit("attributesUpdated", {
          type: "remove",
          attributes: this._attributes,
          name: t,
        }),
        this
      );
    }
    replaceAttributes(t) {
      if (!K(t))
        throw new g(
          "Graph.replaceAttributes: provided attributes are not a plain object.",
        );
      return (
        (this._attributes = t),
        this.emit("attributesUpdated", {
          type: "replace",
          attributes: this._attributes,
        }),
        this
      );
    }
    mergeAttributes(t) {
      if (!K(t))
        throw new g(
          "Graph.mergeAttributes: provided attributes are not a plain object.",
        );
      return (
        P(this._attributes, t),
        this.emit("attributesUpdated", {
          type: "merge",
          attributes: this._attributes,
          data: t,
        }),
        this
      );
    }
    updateAttributes(t) {
      if (typeof t != "function")
        throw new g(
          "Graph.updateAttributes: provided updater is not a function.",
        );
      return (
        (this._attributes = t(this._attributes)),
        this.emit("attributesUpdated", {
          type: "update",
          attributes: this._attributes,
        }),
        this
      );
    }
    updateEachNodeAttributes(t, e) {
      if (typeof t != "function")
        throw new g(
          "Graph.updateEachNodeAttributes: expecting an updater function.",
        );
      if (e && !st(e))
        throw new g(
          "Graph.updateEachNodeAttributes: invalid hints. Expecting an object having the following shape: {attributes?: [string]}",
        );
      let n = this._nodes.values(),
        s,
        o;
      for (; (s = n.next()), s.done !== !0;)
        ((o = s.value), (o.attributes = t(o.key, o.attributes)));
      this.emit("eachNodeAttributesUpdated", { hints: e || null });
    }
    updateEachEdgeAttributes(t, e) {
      if (typeof t != "function")
        throw new g(
          "Graph.updateEachEdgeAttributes: expecting an updater function.",
        );
      if (e && !st(e))
        throw new g(
          "Graph.updateEachEdgeAttributes: invalid hints. Expecting an object having the following shape: {attributes?: [string]}",
        );
      let n = this._edges.values(),
        s,
        o,
        r,
        a;
      for (; (s = n.next()), s.done !== !0;)
        ((o = s.value),
          (r = o.source),
          (a = o.target),
          (o.attributes = t(
            o.key,
            o.attributes,
            r.key,
            a.key,
            r.attributes,
            a.attributes,
            o.undirected,
          )));
      this.emit("eachEdgeAttributesUpdated", { hints: e || null });
    }
    forEachAdjacencyEntry(t) {
      if (typeof t != "function")
        throw new g("Graph.forEachAdjacencyEntry: expecting a callback.");
      Ue(!1, !1, !1, this, t);
    }
    forEachAdjacencyEntryWithOrphans(t) {
      if (typeof t != "function")
        throw new g(
          "Graph.forEachAdjacencyEntryWithOrphans: expecting a callback.",
        );
      Ue(!1, !1, !0, this, t);
    }
    forEachAssymetricAdjacencyEntry(t) {
      if (typeof t != "function")
        throw new g(
          "Graph.forEachAssymetricAdjacencyEntry: expecting a callback.",
        );
      Ue(!1, !0, !1, this, t);
    }
    forEachAssymetricAdjacencyEntryWithOrphans(t) {
      if (typeof t != "function")
        throw new g(
          "Graph.forEachAssymetricAdjacencyEntryWithOrphans: expecting a callback.",
        );
      Ue(!1, !0, !0, this, t);
    }
    nodes() {
      return Array.from(this._nodes.keys());
    }
    forEachNode(t) {
      if (typeof t != "function")
        throw new g("Graph.forEachNode: expecting a callback.");
      let e = this._nodes.values(),
        n,
        s;
      for (; (n = e.next()), n.done !== !0;)
        ((s = n.value), t(s.key, s.attributes));
    }
    findNode(t) {
      if (typeof t != "function")
        throw new g("Graph.findNode: expecting a callback.");
      let e = this._nodes.values(),
        n,
        s;
      for (; (n = e.next()), n.done !== !0;)
        if (((s = n.value), t(s.key, s.attributes))) return s.key;
    }
    mapNodes(t) {
      if (typeof t != "function")
        throw new g("Graph.mapNode: expecting a callback.");
      let e = this._nodes.values(),
        n,
        s,
        o = new Array(this.order),
        r = 0;
      for (; (n = e.next()), n.done !== !0;)
        ((s = n.value), (o[r++] = t(s.key, s.attributes)));
      return o;
    }
    someNode(t) {
      if (typeof t != "function")
        throw new g("Graph.someNode: expecting a callback.");
      let e = this._nodes.values(),
        n,
        s;
      for (; (n = e.next()), n.done !== !0;)
        if (((s = n.value), t(s.key, s.attributes))) return !0;
      return !1;
    }
    everyNode(t) {
      if (typeof t != "function")
        throw new g("Graph.everyNode: expecting a callback.");
      let e = this._nodes.values(),
        n,
        s;
      for (; (n = e.next()), n.done !== !0;)
        if (((s = n.value), !t(s.key, s.attributes))) return !1;
      return !0;
    }
    filterNodes(t) {
      if (typeof t != "function")
        throw new g("Graph.filterNodes: expecting a callback.");
      let e = this._nodes.values(),
        n,
        s,
        o = [];
      for (; (n = e.next()), n.done !== !0;)
        ((s = n.value), t(s.key, s.attributes) && o.push(s.key));
      return o;
    }
    reduceNodes(t, e) {
      if (typeof t != "function")
        throw new g("Graph.reduceNodes: expecting a callback.");
      if (arguments.length < 2)
        throw new g(
          "Graph.reduceNodes: missing initial value. You must provide it because the callback takes more than one argument and we cannot infer the initial value from the first iteration, as you could with a simple array.",
        );
      let n = e,
        s = this._nodes.values(),
        o,
        r;
      for (; (o = s.next()), o.done !== !0;)
        ((r = o.value), (n = t(n, r.key, r.attributes)));
      return n;
    }
    nodeEntries() {
      let t = this._nodes.values();
      return {
        [Symbol.iterator]() {
          return this;
        },
        next() {
          let e = t.next();
          if (e.done) return e;
          let n = e.value;
          return { value: { node: n.key, attributes: n.attributes }, done: !1 };
        },
      };
    }
    export() {
      let t = new Array(this._nodes.size),
        e = 0;
      this._nodes.forEach((s, o) => {
        t[e++] = Kn(o, s);
      });
      let n = new Array(this._edges.size);
      return (
        (e = 0),
        this._edges.forEach((s, o) => {
          n[e++] = Fn(this.type, o, s);
        }),
        {
          options: {
            type: this.type,
            multi: this.multi,
            allowSelfLoops: this.allowSelfLoops,
          },
          attributes: this.getAttributes(),
          nodes: t,
          edges: n,
        }
      );
    }
    import(t, e = !1) {
      if (t instanceof i)
        return (
          t.forEachNode((u, h) => {
            e ? this.mergeNode(u, h) : this.addNode(u, h);
          }),
          t.forEachEdge((u, h, f, c, d, y, E) => {
            e
              ? E
                ? this.mergeUndirectedEdgeWithKey(u, f, c, h)
                : this.mergeDirectedEdgeWithKey(u, f, c, h)
              : E
                ? this.addUndirectedEdgeWithKey(u, f, c, h)
                : this.addDirectedEdgeWithKey(u, f, c, h);
          }),
          this
        );
      if (!K(t))
        throw new g(
          "Graph.import: invalid argument. Expecting a serialized graph or, alternatively, a Graph instance.",
        );
      if (t.attributes) {
        if (!K(t.attributes))
          throw new g(
            "Graph.import: invalid attributes. Expecting a plain object.",
          );
        e
          ? this.mergeAttributes(t.attributes)
          : this.replaceAttributes(t.attributes);
      }
      let n, s, o, r, a;
      if (t.nodes) {
        if (((o = t.nodes), !Array.isArray(o)))
          throw new g("Graph.import: invalid nodes. Expecting an array.");
        for (n = 0, s = o.length; n < s; n++) {
          ((r = o[n]), Hn(r));
          let { key: u, attributes: h } = r;
          e ? this.mergeNode(u, h) : this.addNode(u, h);
        }
      }
      if (t.edges) {
        let u = !1;
        if (
          (this.type === "undirected" && (u = !0),
          (o = t.edges),
          !Array.isArray(o))
        )
          throw new g("Graph.import: invalid edges. Expecting an array.");
        for (n = 0, s = o.length; n < s; n++) {
          ((a = o[n]), Bn(a));
          let { source: h, target: f, attributes: c, undirected: d = u } = a,
            y;
          "key" in a
            ? ((y = e
                ? d
                  ? this.mergeUndirectedEdgeWithKey
                  : this.mergeDirectedEdgeWithKey
                : d
                  ? this.addUndirectedEdgeWithKey
                  : this.addDirectedEdgeWithKey),
              y.call(this, a.key, h, f, c))
            : ((y = e
                ? d
                  ? this.mergeUndirectedEdge
                  : this.mergeDirectedEdge
                : d
                  ? this.addUndirectedEdge
                  : this.addDirectedEdge),
              y.call(this, h, f, c));
        }
      }
      return this;
    }
    nullCopy(t) {
      let e = new i(P({}, this._options, t));
      return (e.replaceAttributes(P({}, this.getAttributes())), e);
    }
    emptyCopy(t) {
      let e = this.nullCopy(t);
      return (
        this._nodes.forEach((n, s) => {
          let o = P({}, n.attributes);
          ((n = new e.NodeDataClass(s, o)), e._nodes.set(s, n));
        }),
        e
      );
    }
    copy(t) {
      if (
        ((t = t || {}),
        typeof t.type == "string" && t.type !== this.type && t.type !== "mixed")
      )
        throw new v(
          `Graph.copy: cannot create an incompatible copy from "${this.type}" type to "${t.type}" because this would mean losing information about the current graph.`,
        );
      if (
        typeof t.multi == "boolean" &&
        t.multi !== this.multi &&
        t.multi !== !0
      )
        throw new v(
          "Graph.copy: cannot create an incompatible copy by downgrading a multi graph to a simple one because this would mean losing information about the current graph.",
        );
      if (
        typeof t.allowSelfLoops == "boolean" &&
        t.allowSelfLoops !== this.allowSelfLoops &&
        t.allowSelfLoops !== !0
      )
        throw new v(
          "Graph.copy: cannot create an incompatible copy from a graph allowing self loops to one that does not because this would mean losing information about the current graph.",
        );
      let e = this.emptyCopy(t),
        n = this._edges.values(),
        s,
        o;
      for (; (s = n.next()), s.done !== !0;)
        ((o = s.value),
          bt(
            e,
            "copy",
            !1,
            o.undirected,
            o.key,
            o.source.key,
            o.target.key,
            P({}, o.attributes),
          ));
      return e;
    }
    toJSON() {
      return this.export();
    }
    toString() {
      return "[object Graph]";
    }
    inspect() {
      let t = {};
      this._nodes.forEach((o, r) => {
        t[r] = o.attributes;
      });
      let e = {},
        n = {};
      this._edges.forEach((o, r) => {
        let a = o.undirected ? "--" : "->",
          u = "",
          h = o.source.key,
          f = o.target.key,
          c;
        o.undirected && h > f && ((c = h), (h = f), (f = c));
        let d = `(${h})${a}(${f})`;
        (r.startsWith("geid_")
          ? this.multi &&
            (typeof n[d] == "undefined" ? (n[d] = 0) : n[d]++,
            (u += `${n[d]}. `))
          : (u += `[${r}]: `),
          (u += d),
          (e[u] = o.attributes));
      });
      let s = {};
      for (let o in this)
        this.hasOwnProperty(o) &&
          !at.has(o) &&
          typeof this[o] != "function" &&
          typeof o != "symbol" &&
          (s[o] = this[o]);
      return (
        (s.attributes = this._attributes),
        (s.nodes = t),
        (s.edges = e),
        N(s, "constructor", this.constructor),
        s
      );
    }
  };
  typeof Symbol != "undefined" &&
    (U.prototype[Symbol.for("nodejs.util.inspect.custom")] =
      U.prototype.inspect);
  Nn.forEach((i) => {
    ["add", "merge", "update"].forEach((t) => {
      let e = i.name(t),
        n = t === "add" ? bt : Jn;
      i.generateKey
        ? (U.prototype[e] = function (s, o, r) {
            return n(
              this,
              e,
              !0,
              (i.type || this.type) === "undirected",
              null,
              s,
              o,
              r,
              t === "update",
            );
          })
        : (U.prototype[e] = function (s, o, r, a) {
            return n(
              this,
              e,
              !1,
              (i.type || this.type) === "undirected",
              s,
              o,
              r,
              a,
              t === "update",
            );
          });
    });
  });
  on(U);
  yn(U);
  Cn(U);
  xn(U);
  var Ce = class extends U {
      constructor(t) {
        let e = P({ type: "directed" }, t);
        if ("multi" in e && e.multi !== !1)
          throw new g(
            "DirectedGraph.from: inconsistent indication that the graph should be multi in given options!",
          );
        if (e.type !== "directed")
          throw new g(
            'DirectedGraph.from: inconsistent "' +
              e.type +
              '" type in given options!',
          );
        super(e);
      }
    },
    Ie = class extends U {
      constructor(t) {
        let e = P({ type: "undirected" }, t);
        if ("multi" in e && e.multi !== !1)
          throw new g(
            "UndirectedGraph.from: inconsistent indication that the graph should be multi in given options!",
          );
        if (e.type !== "undirected")
          throw new g(
            'UndirectedGraph.from: inconsistent "' +
              e.type +
              '" type in given options!',
          );
        super(e);
      }
    },
    Re = class extends U {
      constructor(t) {
        let e = P({ multi: !0 }, t);
        if ("multi" in e && e.multi !== !0)
          throw new g(
            "MultiGraph.from: inconsistent indication that the graph should be simple in given options!",
          );
        super(e);
      }
    },
    je = class extends U {
      constructor(t) {
        let e = P({ type: "directed", multi: !0 }, t);
        if ("multi" in e && e.multi !== !0)
          throw new g(
            "MultiDirectedGraph.from: inconsistent indication that the graph should be simple in given options!",
          );
        if (e.type !== "directed")
          throw new g(
            'MultiDirectedGraph.from: inconsistent "' +
              e.type +
              '" type in given options!',
          );
        super(e);
      }
    },
    Te = class extends U {
      constructor(t) {
        let e = P({ type: "undirected", multi: !0 }, t);
        if ("multi" in e && e.multi !== !0)
          throw new g(
            "MultiUndirectedGraph.from: inconsistent indication that the graph should be simple in given options!",
          );
        if (e.type !== "undirected")
          throw new g(
            'MultiUndirectedGraph.from: inconsistent "' +
              e.type +
              '" type in given options!',
          );
        super(e);
      }
    };
  function ye(i) {
    i.from = function (t, e) {
      let n = P({}, t.options, e),
        s = new i(n);
      return (s.import(t), s);
    };
  }
  ye(U);
  ye(Ce);
  ye(Ie);
  ye(Re);
  ye(je);
  ye(Te);
  U.Graph = U;
  U.DirectedGraph = Ce;
  U.UndirectedGraph = Ie;
  U.MultiGraph = Re;
  U.MultiDirectedGraph = je;
  U.MultiUndirectedGraph = Te;
  U.InvalidArgumentsGraphError = g;
  U.NotFoundGraphError = p;
  U.UsageGraphError = v;
  var Ot = Le($t()),
    Ut = Le(kt()),
    Ct = Le(At()),
    Lt = 10,
    ti = 230,
    We = 14,
    ni = 3,
    xe = !1;
  self.onmessage = function (i) {
    let t = i.data || {};
    if (t.type === "stop") {
      xe = !0;
      return;
    }
    t.type === "start" &&
      ((xe = !1),
      oi(t).catch(function (e) {
        self.postMessage({
          type: "error",
          message: String((e && e.message) || e),
        });
      }));
  };
  function ii(i) {
    let t = i >>> 0 || 1;
    return function () {
      return (
        (t ^= t << 13),
        (t ^= t >>> 17),
        (t ^= t << 5),
        (t >>> 0) / 4294967296
      );
    };
  }
  function ri(i) {
    return i <= 500 ? 300 : i <= 2e3 ? 250 : 200;
  }
  var St = () => new Promise((i) => setTimeout(i, 0));
  async function oi(i) {
    let t = performance.now(),
      n = (i.ids || []).length,
      s = i.widths || [],
      o = i.heights || [],
      r = new Float64Array(n * 2);
    if (n === 0) {
      self.postMessage(
        { type: "done", xy: r, iterations: 0, ms: 0, stopped: !1 },
        [r.buffer],
      );
      return;
    }
    let a = new U({ type: "undirected", multi: !1, allowSelfLoops: !1 }),
      u = ii(n * 2654435761),
      h = Math.sqrt(n) * 10;
    for (let b = 0; b < n; b++)
      a.addNode(b, { x: (u() - 0.5) * h, y: (u() - 0.5) * h });
    for (let [b, R] of i.edges || [])
      b === R ||
        b == null ||
        R == null ||
        b >= n ||
        R >= n ||
        a.updateEdge(b, R, (H) => ({ weight: (H.weight || 0) + 1 }));
    let f = Object.assign({}, Ct.default, {
        barnesHutOptimize: n > 400,
        barnesHutTheta: 1.2,
        strongGravityMode: !0,
        gravity: 0.05,
        scalingRatio: 10,
        slowDown: 1,
        edgeWeightInfluence: 0.5,
      }),
      c = Ut.default.graphToByteArrays(a, (b, R) => R.weight || 1),
      d = c.nodes,
      y = ri(n),
      E = 0,
      C = 5,
      k = 0;
    for (; E < y && !xe;) {
      let b = performance.now(),
        R = Math.min(C, y - E);
      for (let W = 0; W < R; W++) (0, Ot.default)(f, d, c.edges);
      E += R;
      let H = performance.now() - b;
      C = Math.max(1, Math.min(200, Math.round((R * 50) / Math.max(1, H))));
      let J = performance.now();
      (J - k > 80 &&
        ((k = J),
        self.postMessage({
          type: "progress",
          pct: Math.round((E / y) * 90),
          phase: "layout",
        })),
        await St());
    }
    for (let b = 0; b < n; b++)
      ((r[2 * b] = d[b * Lt]), (r[2 * b + 1] = d[b * Lt + 1]));
    let D = [];
    a.forEachEdge(function (b, R, H, J) {
      let W = +H,
        te = +J,
        ce = r[2 * W] - r[2 * te],
        ue = r[2 * W + 1] - r[2 * te + 1];
      D.push(Math.sqrt(ce * ce + ue * ue));
    });
    let I = 1;
    if (D.length) {
      D.sort((R, H) => R - H);
      let b = D[D.length >> 1];
      b > 0 && (I = ti / b);
    } else I = 40;
    let G = 0,
      _ = 0;
    for (let b = 0; b < n; b++) ((G += r[2 * b]), (_ += r[2 * b + 1]));
    ((G /= n), (_ /= n));
    for (let b = 0; b < n; b++)
      ((r[2 * b] = (r[2 * b] - G) * I),
        (r[2 * b + 1] = (r[2 * b + 1] - _) * I));
    let $ = 0,
      V = 0;
    for (let b = 0; b < n; b++)
      (($ += r[2 * b] * r[2 * b] + r[2 * b + 1] * r[2 * b + 1]),
        (V += ((s[b] || 80) + We) * ((o[b] || 30) + We)));
    let m = 2 * Math.PI * ($ / n),
      w = V * ni;
    if (m > 0 && m < w) {
      let b = Math.sqrt(w / m);
      for (let R = 0; R < 2 * n; R++) r[R] *= b;
    }
    (self.postMessage({ type: "progress", pct: 92, phase: "overlap" }),
      await St(),
      si(r, n, s, o));
    let l = Math.round(performance.now() - t);
    self.postMessage(
      { type: "done", xy: r, iterations: E, ms: l, stopped: xe },
      [r.buffer],
    );
  }
  function si(i, t, e, n) {
    let s = 0,
      o = 0;
    for (let a = 0; a < t; a++)
      ((e[a] = (e[a] || 80) + We),
        (n[a] = (n[a] || 30) + We),
        e[a] > s && (s = e[a]),
        n[a] > o && (o = n[a]));
    let r = Math.max(s, o);
    for (let a = 0; a < 40; a++) {
      let u = new Map();
      for (let f = 0; f < t; f++) {
        let c = Math.floor(i[2 * f] / r) + "," + Math.floor(i[2 * f + 1] / r),
          d = u.get(c);
        (d || u.set(c, (d = [])), d.push(f));
      }
      let h = 0;
      for (let f = 0; f < t; f++) {
        let c = Math.floor(i[2 * f] / r),
          d = Math.floor(i[2 * f + 1] / r);
        for (let y = -1; y <= 1; y++)
          for (let E = -1; E <= 1; E++) {
            let C = u.get(c + y + "," + (d + E));
            if (C)
              for (let k of C) {
                if (k <= f) continue;
                let D = i[2 * k] - i[2 * f],
                  I = i[2 * k + 1] - i[2 * f + 1],
                  G = (e[f] + e[k]) / 2 - Math.abs(D),
                  _ = (n[f] + n[k]) / 2 - Math.abs(I);
                if (!(G <= 0 || _ <= 0))
                  if (
                    (h++,
                    D === 0 && I === 0 && ((D = f % 2 ? 1 : -1), (I = 0.5)),
                    G < _)
                  ) {
                    let $ = (G / 2) * (D < 0 ? -1 : 1);
                    ((i[2 * f] -= $), (i[2 * k] += $));
                  } else {
                    let $ = (_ / 2) * (I < 0 ? -1 : 1);
                    ((i[2 * f + 1] -= $), (i[2 * k + 1] += $));
                  }
              }
          }
      }
      if (!h) break;
    }
  }
})();
