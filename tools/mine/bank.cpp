// Searches for good puzzles: random island, hill climbing on the length and variety of the shortest solution.
#include <bits/stdc++.h>
using namespace std;
typedef unsigned long long u64;
static u64 rs;
static inline u64 rnd() {
  rs ^= rs << 13;
  rs ^= rs >> 7;
  rs ^= rs << 17;
  return rs;
}
static inline int ri(int n) { return rnd() % n; }
static inline double rf() { return (rnd() >> 11) * (1.0 / 9007199254740992.0); }
struct Prof {
  const char *t[4];
  double w;
  const char *name;
};
static vector<int> FIX;
static int FH = -1, FC = -1;
static double YEAR = 0;
static vector<Prof> PR = {
    {{"1", "1", "1", "1"}, 7, "ground"},    {{"1#", "1#", "1#", "1#"}, 2.0, "wall"}, {{"1", "1#", "1#", "1#"}, .9, "o0"},
    {{"1#", "1", "1#", "1#"}, .9, "o1"},    {{"1#", "1#", "1", "1#"}, .9, "o2"},     {{"1#", "1#", "1#", "1"}, .9, "o3"},
    {{"1#", "1", "1", "1"}, .7, "s0"},      {{"1", "1#", "1", "1"}, .7, "s1"},       {{"1", "1", "1#", "1"}, .7, "s2"},
    {{"1", "1", "1", "1#"}, .7, "s3"},      {{"1#", "1#", "1", "1"}, .5, "d01"},     {{"1", "1", "1#", "1#"}, .5, "d23"},
    {{"1#", "1", "1#", "1"}, .5, "d02"},    {{"1", "1#", "1", "1#"}, .5, "d13"},     {{"1#", "1", "1", "1#"}, .5, "d03"},
    {{"1", "1#", "1#", "1"}, .5, "d12"},    {{"1*", "1~", "1~", "1~"}, 1.6, "lake"}, {{"1*", "1~", "0", "1~"}, 1.6, "drylake"},
    {{"2", "2", "2", "2"}, .8, "hi2"},      {{"3", "3", "3", "3"}, 1.0, "hi3"},      {{"2", "1", "1", "1"}, .5, "u0"},
    {{"1", "2", "1", "1"}, .5, "u1"},       {{"1", "1", "2", "1"}, .5, "u2"},        {{"1", "1", "1", "2"}, .5, "u3"},
    {{"1", "3", "3", "3"}, .4, "l0"},       {{"3", "1", "3", "3"}, .4, "l1"},        {{"3", "3", "1", "3"}, .4, "l2"},
    {{"3", "3", "3", "1"}, .4, "l3"},       {{"1=", "1=", "1=", "1="}, 6, "h0"},     {{"1S", "1=", "1=", "1="}, 0.7, "h1"},
    {{"1=", "1S", "1=", "1="}, 0.7, "h2"},  {{"1S", "1S", "1=", "1="}, 0.7, "h3"},   {{"1=", "1=", "1S", "1="}, 0.7, "h4"},
    {{"1S", "1=", "1S", "1="}, 0.7, "h5"},  {{"1=", "1S", "1S", "1="}, 0.7, "h6"},   {{"1S", "1S", "1S", "1="}, 0.7, "h7"},
    {{"1=", "1=", "1=", "1S"}, 0.7, "h8"},  {{"1S", "1=", "1=", "1S"}, 0.7, "h9"},   {{"1=", "1S", "1=", "1S"}, 0.7, "h10"},
    {{"1S", "1S", "1=", "1S"}, 0.7, "h11"}, {{"1=", "1=", "1S", "1S"}, 0.7, "h12"},  {{"1S", "1=", "1S", "1S"}, 0.7, "h13"},
    {{"1=", "1S", "1S", "1S"}, 0.7, "h14"}, {{"1S", "1S", "1S", "1S"}, 1.2, "h15"},  {{"3=", "3=", "3=", "3="}, .0, "loft"},
    {{"2=", "1=", "1=", "1="}, .0, "b0"},   {{"4", "4", "4", "4"}, .5, "hi4"},       {{"4", "1", "1", "1"}, .3, "t0"},
    {{"1", "4", "1", "1"}, .3, "t1"},       {{"1", "1", "4", "1"}, .3, "t2"},        {{"1", "1", "1", "4"}, .3, "t3"},
    {{"3", "1", "1", "1"}, .5, "p0"},       {{"1", "3", "1", "1"}, .5, "p1"},        {{"1", "1", "3", "1"}, .5, "p2"},
    {{"1", "1", "1", "3"}, .5, "p3"},
};
static int X, Z, N, NC, GATES, START;
static double PW;
struct Lev {
  vector<int> p;
  int hero, cat;
  vector<int> cr;
  int plate, gate, plate2;
};
struct Comp {
  signed char top[256];
  bool wat[256], blk[256];
  int gate, plate, plate2;
  int nb[256][2][4];
};
static void comp(const Lev &L, Comp &C) {
  for (int w = 0; w < 4; w++)
    for (int z = 0; z < Z; z++)
      for (int x = 0; x < X; x++) {
        int c = x + X * (z + Z * w);
        const char *t = PR[L.p[x + X * z]].t[w];
        int h = t[0] == '.' ? 20 : t[0] - '0';
        C.wat[c] = t[1] == '~';
        C.blk[c] = t[0] == '.' || t[1] == '#' || t[1] == 'T' || t[1] == 'M' || t[1] == 'S';
        C.top[c] = C.blk[c] ? h + 7 : C.wat[c] ? h - 1 : h;
        for (int r = 0; r < 2; r++)
          for (int d = 0; d < 4; d++) {
            int x2 = x, z2 = z, w2 = w;
            if (d == 2)
              z2++;
            else if (d == 3)
              z2--;
            else if (!r)
              x2 += d ? -1 : 1;
            else
              w2 = (w2 + (d ? 3 : 1)) & 3;
            C.nb[c][r][d] = (x2 < 0 || z2 < 0 || x2 >= X || z2 >= Z) ? -1 : x2 + X * (z2 + Z * w2);
          }
      }
  for (int c = 0; c < N; c++)
    for (int r = 0; r < 2; r++)
      for (int d = 0; d < 4; d++) {
        int q = C.nb[c][r][d];
        if (q >= 0 && PR[L.p[q % (X * Z)]].t[q / (X * Z)][0] == '.')
          C.nb[c][r][d] = -1;
      }
  C.gate = L.gate;
  C.plate = L.plate;
  C.plate2 = L.plate2;
}
struct St {
  unsigned char c, r, k[3];
};
static vector<u64> HT;
static vector<unsigned> HS;
static unsigned stamp = 0;
static const unsigned HM = (1u << 20) - 1;
struct Res {
  int len = -1, push = 0, turns = 0, seas = 0;
  int states = 0;
  vector<int> path;
  int dead = 0;
};
static inline bool stepf(const Comp &C, const St &s, int d, int cat, St &o, bool &pushed) {
  int H = C.top[s.c];
  for (int i = 0; i < NC; i++)
    if (s.k[i] == s.c)
      H++;
  int c2 = C.nb[s.c][s.r][d];
  if (c2 < 0)
    return false;
  int n2 = 0;
  for (int i = 0; i < NC; i++)
    if (s.k[i] == c2)
      n2++;
  auto on = [&](int q) {
    if (s.c == q)
      return true;
    for (int i = 0; i < NC; i++)
      if (s.k[i] == q)
        return true;
    return false;
  };
  auto shut = [&](int q) {
    if (C.gate != q || C.gate < 0)
      return false;
    if (on(q))
      return false;
    return !(on(C.plate) && (C.plate2 < 0 || on(C.plate2)));
  };
  if (shut(c2))
    return false;
  if (C.wat[c2] && !n2)
    return false;
  int T = C.top[c2] + n2;
  pushed = false;
  if (n2 > 0 && T == H + 1) {
    int c3 = C.nb[c2][s.r][d];
    if (c3 >= 0 && !shut(c3) && c3 != s.c && c3 != cat) {
      int T3 = C.top[c3];
      for (int i = 0; i < NC; i++)
        if (s.k[i] == c3)
          T3++;
      if (T3 <= H) {
        o = s;
        o.c = c2;
        for (int i = 0; i < NC; i++)
          if (o.k[i] == c2) {
            o.k[i] = c3;
            break;
          }
        if (NC > 1 && o.k[0] > o.k[1])
          swap(o.k[0], o.k[1]);
        if (NC > 2) {
          if (o.k[1] > o.k[2])
            swap(o.k[1], o.k[2]);
          if (o.k[0] > o.k[1])
            swap(o.k[0], o.k[1]);
        }
        pushed = true;
        return true;
      }
    }
  }
  if (T - H > 1)
    return false;
  o = s;
  o.c = c2;
  return true;
}
static int LIM = 120000;
static vector<St> Q;
static vector<int> P;
static vector<char> A;
static Res solve(const Lev &L, const Comp &C) {
  Res R;
  stamp++;
  Q.clear();
  P.clear();
  A.clear();
  St s;
  s.c = L.hero;
  s.r = 0;
  for (int i = 0; i < 3; i++)
    s.k[i] = i < NC ? L.cr[i] : 0;
  sort(s.k, s.k + NC);
  auto key = [&](const St &t) {
    u64 k = t.c * 2 + t.r;
    for (int i = 0; i < NC; i++)
      k = k * 256 + t.k[i];
    return k;
  };
  auto ins = [&](u64 k) {
    u64 h = k * 0x9E3779B97F4A7C15ULL;
    unsigned i = (h >> 40) & HM;
    while (HS[i] == stamp) {
      if (HT[i] == k)
        return false;
      i = (i + 1) & HM;
    }
    HS[i] = stamp;
    HT[i] = k;
    return true;
  };
  ins(key(s));
  Q.push_back(s);
  P.push_back(-1);
  A.push_back(-1);
  for (size_t q = 0; q < Q.size(); q++) {
    if ((int)Q.size() > LIM) {
      R.states = Q.size();
      return R;
    }
    for (int a = 0; a < 5; a++) {
      St o;
      bool pu = false;
      if (a == 4) {
        o = Q[q];
        o.r ^= 1;
      } else if (!stepf(C, Q[q], a, L.cat, o, pu))
        continue;
      if (!ins(key(o)))
        continue;
      Q.push_back(o);
      P.push_back(q);
      A.push_back(a);
      if (o.c == L.cat) {
        int i = Q.size() - 1;
        int m = 0;
        while (P[i] >= 0) {
          R.path.push_back(A[i]);
          if (A[i] == 4)
            R.turns++;
          else {
            St t;
            bool pq = false;
            stepf(C, Q[P[i]], A[i], L.cat, t, pq);
            if (pq)
              R.push++;
          }
          m |= 1 << (Q[i].c / (X * Z));
          i = P[i];
        }
        reverse(R.path.begin(), R.path.end());
        R.len = R.path.size();
        R.seas = __builtin_popcount(m);
        R.states = Q.size();
        return R;
      }
    }
  }
  R.states = Q.size();
  return R;
}
static bool ok(const Lev &L) {
  if (FH >= 0 && L.hero != FH)
    return false;
  if (FC >= 0 && L.cat != FC)
    return false;
  auto tok = [&](int c) { return PR[L.p[c % (X * Z)]].t[c / (X * Z)]; };
  auto g = [&](int c) {
    const char *t = tok(c);
    return t[0] != '.' && t[1] != '#' && t[1] != '~' && t[1] != 'T' && t[1] != 'M' && t[1] != 'S';
  };
  if (!g(L.hero) || !g(L.cat) || L.hero == L.cat)
    return false;
  if (L.hero / (X * Z) != START)
    return false;
  set<int> u = {L.hero, L.cat};
  for (int c : L.cr) {
    if (!g(c) || tok(c)[0] == '0' || !u.insert(c).second)
      return false;
  }
  if (GATES) {
    if (!g(L.plate) || !g(L.gate) || !u.insert(L.plate).second || !u.insert(L.gate).second)
      return false;
    if (GATES > 1 && (!g(L.plate2) || !u.insert(L.plate2).second))
      return false;
  }
  return true;
}
static double clutter(const Lev &L) {
  double k = 0;
  for (size_t i = 0; i < L.p.size(); i++)
    if (FIX[i] < 0) {
      int p = L.p[i];
      k += (p == 0 || !strcmp(PR[p].name, "h0")) ? 0 : (p == 1 || !strcmp(PR[p].name, "h15")) ? .55 : p == 16 || p == 17 ? .6 : .9;
    }
  return k;
}
static double TGT = 30, PT = 8, TT = 8, LIT = 0;
static double smoothness(const Lev &L) {
  double k = 0;
  for (int z = 0; z < Z; z++)
    for (int x = 0; x < X; x++) {
      int p = L.p[x + X * z];
      if (!p)
        continue;
      if (x + 1 < X && L.p[x + 1 + X * z] == p)
        k += 1;
      if (z + 1 < Z && L.p[x + X * (z + 1)] == p)
        k += 1;
    }
  return k;
}
static double revisits(const Lev &L, const Comp &C, const Res &R) {
  static int seen[256][2];
  static int st = 0;
  st++;
  St s;
  s.c = L.hero;
  s.r = 0;
  for (int i = 0; i < 3; i++)
    s.k[i] = i < NC ? L.cr[i] : 0;
  sort(s.k, s.k + NC);
  int v = 0;
  seen[s.c][s.r] = st;
  for (int a : R.path) {
    St o;
    bool p;
    if (a == 4) {
      o = s;
      o.r ^= 1;
    } else
      stepf(C, s, a, L.cat, o, p);
    s = o;
    if (seen[s.c][s.r] == st)
      v++;
    else
      seen[s.c][s.r] = st;
  }
  return v;
}
static double score(const Lev &L, Res &R) {
  if (!ok(L))
    return -1e9;
  Comp C;
  comp(L, C);
  R = solve(L, C);
  if (R.len < 0)
    return -500 - (R.states > LIM ? 200 : 0) + R.states * 1e-4;
  double litter = 0;
  {
    St q;
    q.c = L.hero;
    q.r = 0;
    for (int i = 0; i < 3; i++)
      q.k[i] = i < NC ? L.cr[i] : 0;
    sort(q.k, q.k + NC);
    int home[3], touched = 0;
    for (int i = 0; i < NC; i++)
      home[i] = q.k[i];
    bool gate = false;
    int wu = 0, lo = 0, hi = 0;
    vector<int> mv(256, 0);
    for (int a : R.path) {
      St o;
      bool p = false;
      if (a == 4) {
        o = q;
        o.r ^= 1;
      } else
        stepf(C, q, a, L.cat, o, p);
      if (p)
        mv[o.c] = 1;
      for (int i = 0; i < NC; i++)
        if (o.k[i] == o.c)
          mv[o.c] = 1;
      if (o.c == L.gate)
        gate = true;
      if (a < 2 && q.r == 1 && o.c != q.c) {
        wu += a ? -1 : 1;
        lo = min(lo, wu);
        hi = max(hi, wu);
      }
      q = o;
    }
    if (YEAR > 0)
      litter -= YEAR * min(4, hi - lo);
    for (int i = 0; i < NC; i++)
      if (!mv[home[i]])
        litter += 9;
    if (GATES && !gate)
      litter += 16;
  }
  return min((double)R.len, TGT) - max(0., R.len - TGT) * .6 + min((double)R.push, PT) * 2.2 + min((double)R.turns, TT) * 1.2 + R.seas * 3 -
         clutter(L) * PW + smoothness(L) * .35 * min(1., PW) - revisits(L, C, R) * .7 - max(0, R.states - 30000) * 3e-4 - (LIT = litter, litter);
}
static double tw = 0;
static int HB = 0;
static int rp() {
  double r = rf() * tw;
  for (size_t i = 0; i < PR.size(); i++) {
    r -= PR[i].w;
    if (r <= 0)
      return i;
  }
  return 0;
}
static void mutate(Lev &L) {
  int n = X * Z, k = 1 + (rf() < .35) + (rf() < .12);
  while (k--) {
    double r = rf();
    if (r < .58) {
      int q = ri(n);
      if (FIX[q] < 0)
        L.p[q] = rf() < .3 ? HB : rp();
    } else if (r < .66) {
      int a = ri(n), b = ri(n);
      if (FIX[a] < 0 && FIX[b] < 0)
        swap(L.p[a], L.p[b]);
    } else if (r < .74) {
      if (FH < 0)
        L.hero = START * n + ri(n);
    } else if (r < .81) {
      if (FC < 0)
        L.cat = ri(4 * n);
    } else if (r < .92 && NC)
      L.cr[ri(NC)] = rf() < .5 ? ri(4 * n) : (L.cr[ri(NC)] % n) + n * ri(4);
    else if (GATES) {
      int q = ri(GATES > 1 ? 3 : 2);
      (q == 0 ? L.plate : q == 1 ? L.gate : L.plate2) = ri(4 * n);
    }
  }
}
static void print(const Lev &L, const Res &R, double sc) {
  const char *AR[5] = {"→", "←", "↓", "↑", "T"};
  printf("## score %.1f len %d push %d turns %d seas %d states %d clutter %.1f\n", sc, R.len, R.push, R.turns, R.seas, R.states, clutter(L));
  for (int a : R.path)
    printf("%s", AR[a]);
  printf("\n");
  for (int w = 0; w < 4; w++) {
    printf("`\n");
    for (int z = 0; z < Z; z++) {
      for (int x = 0; x < X; x++) {
        int c = x + X * (z + Z * w);
        string t = PR[L.p[x + X * z]].t[w];
        if (c == L.hero)
          t += "H";
        if (c == L.cat)
          t += "K";
        for (int k : L.cr)
          if (k == c)
            t += "o";
        if (GATES) {
          if (c == L.plate || (GATES > 1 && c == L.plate2))
            t += "a";
          if (c == L.gate)
            t += "A";
        }
        printf("%-4s", t.c_str());
      }
      printf("\n");
    }
    printf("`%s", w < 3 ? ", " : "\n");
  }
  fflush(stdout);
}

/* builds a bank of daily puzzles: one line each */
int main(int c, char **v) {
  int tier = atoi(v[1]), want = atoi(v[2]);
  double secs = atof(v[3]);
  rs = (u64)(atoll(v[4]) * 7 + tier + 1) * 0x9E3779B97F4A7C15ULL + 99;
  for (int i = 0; i < 30; i++)
    rnd();
  struct Tier {
    int cr, g, len;
    double push, turns, clean;
  } TR[7] = {{0, 0, 15, 0, 5, 1.1}, {1, 0, 17, 4, 4, 1.7}, {1, 0, 22, 5, 6, 1.6},  {1, 0, 28, 7, 8, 1.5},
             {2, 0, 31, 9, 8, 1.4}, {1, 1, 34, 8, 9, 1.4}, {2, 1, 42, 11, 11, 1.2}};
  Tier T = TR[tier];
  NC = T.cr;
  GATES = T.g;
  TGT = T.len;
  PT = T.push;
  TT = T.turns;
  PW = T.clean;
  LIM = 60000;
  YEAR = tier == 3 ? 2 : 0;
  PR.push_back({{".", ".", ".", "."}, 0, "void"});
  PR.push_back({{"1T", "1T", "1T", "1T"}, 0, "tree"});
  int VO = PR.size() - 2, TE = PR.size() - 1;
  for (auto &p : PR)
    if (p.name[0] == 'h' && isdigit(p.name[1]))
      p.w = 0;
  HB = 0;
  if (v[1][0] == 'x') {
    return 0;
  }
  if (tier == 0 && want == 0) {
    for (size_t i = 0; i < PR.size(); i++)
      printf("%s %s %s %s\n", PR[i].t[0], PR[i].t[1], PR[i].t[2], PR[i].t[3]);
    return 0;
  }
  HT.resize(HM + 1);
  HS.assign(HM + 1, 0);
  for (auto &p : PR)
    tw += p.w;
  auto t0 = chrono::steady_clock::now();
  auto el = [&] { return chrono::duration<double>(chrono::steady_clock::now() - t0).count(); };
  int got = 0;
  while (got < want && el() < secs) {
    X = 6 + ri(3);
    Z = 4 + ri(2);
    if (tier < 2) {
      X = 5 + ri(3);
      Z = 4 + ri(2);
    }
    N = X * Z * 4;
    int n = X * Z;
    START = ri(4);
    FIX.assign(n, -1);
    auto cor = [&](int x, int z, double pv, double pt) {
      double r = rf();
      if (r < pv)
        FIX[x + X * z] = VO;
      else if (r < pv + pt)
        FIX[x + X * z] = TE;
    };
    cor(0, 0, .40, .45);
    cor(X - 1, 0, .45, .40);
    cor(0, Z - 1, .65, 0);
    cor(X - 1, Z - 1, .65, 0);
    if (rf() < .25)
      FIX[1 + X * (Z - 1)] = VO;
    if (rf() < .25)
      FIX[X - 2 + X * (Z - 1)] = VO;
    if (rf() < .12)
      FIX[X - 1 + X * 1] = VO;
    Lev L;
    Res R;
    double s = -1e9;
    for (int tr = 0; tr < 20000 && s < -1e8; tr++) {
      L.p.assign(n, 0);
      for (int i = 0; i < n; i++)
        L.p[i] = FIX[i] >= 0 ? FIX[i] : rf() < .55 ? 0 : rp();
      L.hero = START * n + ri(n);
      L.cat = ri(4 * n);
      L.cr.clear();
      for (int i = 0; i < NC; i++)
        L.cr.push_back(ri(4 * n));
      L.plate = GATES ? ri(4 * n) : -1;
      L.gate = GATES ? ri(4 * n) : -1;
      L.plate2 = -1;
      s = score(L, R);
    }
    if (s < -1e8)
      continue;
    const int IT = tier < 3 ? 4200 : tier < 5 ? 5200 : 6200;
    Lev B = L;
    double bs = s;
    int since = 0;
    for (int it = 0; it < IT; it++) {
      double Tm = 6 * pow(.05, it / (double)IT);
      Lev M = L;
      mutate(M);
      Res r;
      double q = score(M, r);
      if (q >= s || rf() < exp((q - s) / Tm)) {
        L = M;
        s = q;
      }
      if (s > bs + .01) {
        bs = s;
        B = L;
        since = 0;
      } else if (++since > 1800)
        break;
      if (it == 1500 && bs < TGT * .55)
        break;
    }
    for (int pass = 0; pass < 2; pass++)
      for (int i = 0; i < n; i++)
        for (int alt : {0, 1}) {
          if (B.p[i] == alt || FIX[i] >= 0)
            continue;
          Lev M = B;
          M.p[i] = alt;
          Res r;
          double q = score(M, r);
          if (q >= bs - .35) {
            bs = q;
            B = M;
          }
        }
    Res r;
    score(B, r);
    if (r.len < TGT - 1 || r.len > TGT + 4 || LIT > 0 || r.seas < (tier ? 3 : 2) || r.states > 45000 || r.push < T.push * .6)
      continue;
    got++;
    printf("%d %d %d ", tier, X, Z);
    for (int p : B.p)
      printf("%c", p < 26 ? 'a' + p : p < 52 ? 'A' + p - 26 : p < 62 ? '0' + p - 52 : '!' + p - 62);
    printf(" %d %d ", B.hero, B.cat);
    for (int i = 0; i < NC; i++)
      printf("%s%d", i ? "," : "", B.cr[i]);
    if (!NC)
      printf("-");
    if (GATES)
      printf(" %d %d", B.plate, B.gate);
    else
      printf(" - -");
    printf(" %d %d %d\n", r.len, r.push, r.states);
    fflush(stdout);
  }
  fprintf(stderr, "tier %d got %d in %.0fs\n", tier, got, el());
}
