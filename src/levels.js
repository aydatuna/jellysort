// The 50 orders, ten per customer. How to read the maps is explained at the top of solver.js.
// best: fewest moves known. moves: best plus room to think and to put a mistake right (none = no limit).
// star: moves left over that earn three stars; half of that earns two, finishing earns one. Set so that a simulated player who looks two pushes ahead gets three about half the time.
// A finished mould stays finished: its jelly is served, and the others jump over the lid it leaves.
// Pace: 1-5 calm, 6 a full tray, 7 moulds that touch and share their rows, 11 flaps, 16 a fruit that fits nowhere and stays in the hand,
// 21 ice (a frozen jelly that lets go when the first mould is finished), 31 powdered sugar (the fruit only shows once that jelly comes into the hand), 33 ice with flaps,
// 41-50 everything mixed. Peaks at 20, 30, 40 and 50, and a lighter order after every hard one. The spoon (booster) arrives at 20; 30, 40 and 50 leave less room (best plus 4 or 5) so that it is worth using.
const LEVELS = [
  // ---- customer 1
  { map: 'sss', jelly: 'ssl', hand: 's', best: 1, tag: 'Kolay', tip: 'Bir jöle lütfen! Elindekini oka sürükle.' },
  { map: 'sss/lll/bbb', jelly: 'ssl/llb/bbs', hand: 's', lines: '-c0 -c1 -c2', best: 3, tag: 'Kolay', tip: 'Çıkan jöle eline gelir. Her kalıp kendi meyvesini ister.' },
  { map: '.s./sss/.s.', jelly: '.s./sls/.s.', hand: 's', best: 2, tag: 'Kolay', tip: 'Ortadaki jöle iki sıraya birden ait.' },
  { map: '.s./sss/.s./lll', jelly: '.s./sls/.l./ssl', hand: 'l', best: 4, moves: 9, star: 4, tag: 'Kolay', tip: 'Hamlelerin sayılı ama acele yok, beklerim.' },
  { map: 'slb/slb/slb', jelly: 'bsl/lsl/lsb', hand: 'b', lines: '-r0 -r1 -r2', best: 8, moves: 13, star: 4, tag: 'Kolay', tip: 'Acelen varsa oka dokunman da yeter.' },
  { map: 'sss/lll/bbb/ppp', jelly: 'bll/psp/blb/pss', hand: 's', lines: '-c0 -c1 -c2', best: 10, moves: 15, star: 4, tag: 'Kolay', tip: 'Hamlen artarsa yıldızın da artar!' },
  { map: 'lll/ppp', jelly: 'ppp/lll', hand: 'l', best: 3, moves: 8, star: 4, tag: 'Kolay', tip: 'Komşu kalıplar aynı sıraları paylaşır.' },
  { map: 'ssl/ssl/bbb', jelly: 'bbs/bbs/ssl', hand: 'l', best: 5, moves: 10, star: 4, tag: 'Kolay', tip: 'Biten kalıp bozulmaz, jöleler üstünden atlar.' },
  { map: 'bbbl/blll', jelly: 'lllb/lbbb', hand: 'l', best: 4, moves: 9, star: 4, tag: 'Kolay' },
  { map: 'ss.pp/sbbbp/.bbb.', jelly: 'bp.sb/bpbsb/.pbs.', hand: 'p', lines: '-r0 -r0b -r2', best: 8, moves: 13, star: 4, tag: 'Kolay' },
  // ---- customer 2
  { map: 'sss/lll', jelly: 'ssl/sll', hand: 's', lines: 'r0> r1< -c0 -c1 -c2', best: 2, moves: 7, star: 4, tag: 'Kolay', tip: 'Kapaktan jöle çıkar ama giremez.' },
  { map: 'bbb/.l./ppp', jelly: 'ppp/.b./blb', hand: 'l', lines: 'r2> c1>', best: 6, moves: 11, star: 4, tag: 'Kolay' },
  { map: 'sssg/lllg/pppg', jelly: 'lgps/pgsp/lgps', hand: 'l', lines: 'r1>', best: 7, moves: 13, star: 3, tag: 'Orta' },
  { map: 'lll/l.l/ppp/.p.', jelly: 'plp/p.p/lll/.p.', hand: 'l', lines: 'r2< c0<', best: 5, moves: 10, star: 4, tag: 'Kolay' },
  { map: 'ppp/sss/ggg/lll', jelly: 'glg/lgp/lsp/sps', hand: 'l', lines: 'r1> r3> c0<', best: 8, moves: 13, star: 4, tag: 'Kolay' },
  { map: 'lllb/lbbb', jelly: 'bbbl/blll', hand: 'g', best: 5, moves: 10, star: 4, tag: 'Kolay', tip: 'Bir meyve fazla geldi. O, elinde kalsın.' },
  { map: 'p.s/pps/p.s/lll', jelly: 'l.l/plp/p.p/sss', hand: 'p', best: 7, moves: 12, star: 4, tag: 'Kolay' },
  { map: 'pggg/pssg/pssg', jelly: 'spsp/gspg/pggs', hand: 'g', lines: 'r1< r2>', best: 6, moves: 12, star: 4, tag: 'Orta' },
  { map: 'bbb/b.b/lll/.l.', jelly: 'lbl/l.l/blb/.b.', hand: 'b', lines: 'r0< r2< c0< c2>', best: 5, moves: 10, star: 4, tag: 'Kolay' },
  { map: 'sssb/sbbb/pppp', jelly: 'bbpp/ssss/bbpp', hand: 'b', best: 6, moves: 11, star: 4, tag: 'Orta', tip: 'Yeni bir yardımcın var! Sağdaki düğme elindekini değiştirir.' },
  // ---- customer 3
  { map: 'sss/lll/bbb', jelly: 'bsb/Sbs/lsl', hand: 'l', best: 5, moves: 10, star: 4, tag: 'Kolay', tip: 'Donan jöle, ilk kalıp bitince çözülür.' },
  { map: 'sll/ssl/bbb', jelly: 'lss/bbb/llS', hand: 'b', best: 7, moves: 12, star: 4, tag: 'Kolay' },
  { map: 'ssbb/slgb/ssbb', jelly: 'bbgs/sbss/bbls', hand: 'g', best: 7, moves: 12, star: 4, tag: 'Kolay' },
  { map: 'sss/.l./lll/.l./bbb', jelly: 'lls/.b./sbs/.b./sll', hand: 'l', best: 7, moves: 12, star: 3, tag: 'Kolay' },
  { map: 'ssll/s..l/bbbb', jelly: 'sbbs/l..B/slls', hand: 'b', best: 8, moves: 13, star: 3, tag: 'Orta' },
  { map: 'ggsbb/ggsbb/ggsbb', jelly: 'bgbgb/bsgsb/ggbgg', hand: 's', lines: 'c0<', best: 6, moves: 11, star: 2, tag: 'Kolay' },
  { map: 'llll/s..b/ssbb', jelly: 'blls/b..s/lbsl', hand: 'l', lines: 'r2<', best: 7, moves: 12, star: 4, tag: 'Orta' },
  { map: '..s../.sss./bbbbb', jelly: '..b../.bbb./sssss', hand: 'b', lines: 'r1> c1>', best: 6, moves: 11, star: 4, tag: 'Kolay' },
  { map: 'ssp/spp/bbb/lll', jelly: 'bbb/lbl/ppp/sls', hand: 's', best: 7, moves: 12, star: 4, tag: 'Kolay' },
  { map: 'sssl/sbbl/sbbl/slll', jelly: 'lbbl/ssls/sbss/bllb', hand: 'l', lines: 'r3< c0>', best: 8, moves: 12, star: 2, tag: 'Çok zor' },
  // ---- customer 4
  { map: '.l./llg/lgg/.g.', jelly: '.g./ggl/gll/.l.', sugar: '.-./x--/--x/.-.', hand: 'g', lines: 'c1>', best: 5, moves: 12, star: 6, tag: 'Kolay', tip: 'Pudranın altında ne var? Eline gelince göreceğiz!' },
  { map: 'ssgg/ssgg/llll', jelly: 'slls/gggg/slls', sugar: '-x-x/---x/-x-x', hand: 'g', lines: 'c0< r0>', best: 6, moves: 13, star: 4, tag: 'Orta' },
  { map: 'ppb/pbb/ggg', jelly: 'bpg/pgP/gpb', hand: 'b', lines: 'r0>', best: 5, moves: 10, star: 4, tag: 'Orta' },
  { map: '.gg/pgg/ppl/.ll', jelly: '.lp/ggp/ggp/.lp', sugar: '.x-/-x-/-x-/.x-', hand: 'l', lines: 'c2> r1> -c0', best: 5, moves: 12, star: 4, tag: 'Kolay' },
  { map: 'llb/lbb/sss/ppp', jelly: 'bps/bpl/pls/bls', sugar: '---/-x-/-x-/x-x', hand: 's', lines: 'c2< c1<', best: 7, moves: 14, star: 5, tag: 'Orta' },
  { map: 'sss/s.s/lll/l.l', jelly: 'sll/l.s/lbs/l.s', sugar: 'x-x/-.-/xxx/-.-', hand: 's', lines: 'r0< r2>', best: 6, moves: 13, star: 6, tag: 'Orta' },
  { map: 'ppps/p..s/ggss', jelly: 'gssp/p..p/gSsp', hand: 'p', lines: 'c3< c0<', best: 7, moves: 12, star: 4, tag: 'Zor' },
  { map: 'gssp/ggsp/bbbp', jelly: 'bpbg/gsss/pbpg', sugar: '-xx-/--x-/-xx-', hand: 's', lines: 'r0<', best: 7, moves: 14, star: 3, tag: 'Orta' },
  { map: 'ppp/lpp/lll', jelly: 'lsl/plp/ppp', sugar: 'x--/xx-/x--', hand: 'l', lines: 'r0> r1<', best: 5, moves: 12, star: 3, tag: 'Kolay' },
  { map: 'sspp/slbp/slbp/llbb', jelly: 'pllp/lppl/bssb/bssb', sugar: '---x/x-x-/x-x-/---x', hand: 's', lines: 'r1< c2>', best: 9, moves: 14, star: 2, tag: 'Çok zor' },
  // ---- customer 5
  { map: 'ssl/s.l/bbl/bbl', jelly: 'blb/b.b/lsl/Sls', hand: 'l', lines: 'r0>', best: 7, moves: 12, star: 3, tag: 'Kolay' },
  { map: 'pggs/ppgs/llls', jelly: 'gllp/ssgs/gppl', sugar: 'xx--/---x/xx--', hand: 'p', lines: 'r0< r1>', best: 8, moves: 15, star: 3, tag: 'Orta' },
  { map: 'ppp/g.l/g.l/ggl', jelly: 'glG/l.p/l.p/gpg', hand: 'g', lines: 'r0< c2<', best: 8, moves: 13, star: 3, tag: 'Zor' },
  { map: 'sss/l.b/llb', jelly: 'blp/l.l/sss', hand: 'b', lines: 'c2<', best: 6, moves: 11, star: 2, tag: 'Kolay' },
  { map: 'ssbb/sllb/pllb/pppb', jelly: 'lplp/bsbs/bsbs/lplp', sugar: '-x-x/---x/---x/-x-x', hand: 'b', lines: 'r3<', best: 9, moves: 16, star: 2, tag: 'Zor' },
  { map: 'ssl/s.l/bbb', jelly: 'bbb/g.s/lsl', hand: 's', lines: 'c2< c0<', best: 6, moves: 11, star: 4, tag: 'Orta' },
  { map: 'ppll/pbbl/ssbl/ssss', jelly: 'plss/sbpb/lPls/ssbp', hand: 'l', best: 8, moves: 13, star: 3, tag: 'Zor' },
  { map: 'llss/lbbs/llss/pppp', jelly: 'lpll/bsps/bsps/lpll', sugar: 'x--x/----/-xx-/-xx-', hand: 's', lines: 'r0<', best: 8, moves: 15, star: 2, tag: 'Zor' },
  { map: '.l./lll/ppp/.p.', jelly: '.p./ppp/lll/.s.', hand: 'l', lines: 'r2>', best: 5, moves: 10, star: 4, tag: 'Kolay' },
  { map: 'pssg/pllg/pllg/pbbg', jelly: 'lggl/pPpp/bssb/lggl', sugar: 'x--x/----/-xx-/-xx-', hand: 'p', lines: 'c3< c2<', best: 11, moves: 16, star: 2, tag: 'Çok zor', tip: 'Son sipariş! Sana güveniyorum.' },
];
