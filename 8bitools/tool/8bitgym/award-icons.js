// Original 16×16 sprites. Commands are palette, x/y and inclusive end x/y in hexadecimal.
const AwardArt=(()=>{
  const sprites={
    seed:'g78 g788e G1486 G2577 g3465 G9acc G91e4 G8296 g93c5 w94b4 b4cbe B6b9e',
    glove:'r42b9 r359a R73c8 R568a r1a5c R2b5d w2798 w487a p4475 w4262 r7aab',
    boots:'b32 b3258 b73a8 b396b b6acb Y3555 Y76a7 w3c7d w8cdd w9aBa y4475 y4474',
    shield:'w32c4 w2589 w85d9 w49ba w5bbb w6cac w7d8d u34c8 u49b9 u5aaa u6b9b u7c8c y758a y56a7',
    sword:'wC1e3 wB2d4 wA3c5 w94b6 w85a7 w7698 w6789 w587a Wc4 Wb5 Wa6 W97 W88 W79 W6a y48 y59 y6a y7b y8c y38 y8d b4b5c y2c3e',
    hundred:'w122b w13 r529b k638a rB2eb kC3da y1ded',
    crown:'y36cB y24 y35 y6387 y7283 yD4 yC5 k4486 y7688 y27da Y2bdc w23 w72 wD3 r48 r88 rb8 w3aaa',
    phoenix:'r11 rE1 r22 rD2 r23 rD3 r34 rC4 r25 rD5 r36 rC6 r46 rB6 r4788 r87C8 r58a9 o64a9 y7389 y59aa r6bac r7c8e o5b oAb y8294 w83 r13 rE3 r24 rD4 r35 rC5 r56 rA6',
    dragon:'g33b9 g51b8 g2337 g759c G5aca G9bde g31 g42 g90 gA1 y51 yA0 k34 k74 w5474 r17a7 w29 w59 w89 y1b4c r0d3e',
    spark:'o7194 o5688 o1bce r49bd r3a7c r5aab y5a9d y789d w6c8d y3285 oC2d4',
    calendar:'w22dd r22d5 W4146 Wb1b6 g3839 g49 g5a g6b g7a g89 g98 ga7 g495a g6a7b g899a ga7b8',
    double:'u2188 u1368 k2376 y34 y56 y46 W65db W56cc k76ba w76c6 r88 rA8 r9a',
    fire:'r719d r589d r469c r35ac r3abd r53a9 r83b9 k64a4 k3546 o46bc o78cc o65a9 y69ad y879c w7b8d',
    clock:'r1263 r92d3 W43bb W24dc W16e9 W4bBd k44bb k35ca k26d9 y7488 y78a9 w6373 W2d3e WBdCe',
    anvil:'W23d6 W1485 W0494 W35b7 W589a W69aa W3cce w23d3 Wd1e4 y62 y81 yA0',
    chain:'W32a7 W2376 k3466 W68dc W79ed k89cB w3272 w6b8b u6689 u789a',
    sun:'y718e y17e8 y34cb y43bc o53ab o45ba o2d y2c y3b yC3 yD2 y3c y33 w57a8 w748b',
    return:'g4396 g96da gA5b5 gB6db g9acc g35 g24 g15 g16 g27 g38 g49 g57 g66 g75 g4495 w4474',
    bolt:'y72c2 y6394 y5576 y3789 y48b8 y789b y6a9c y5d6e w7393 w4585',
    target:'r33cc r42bD r25da w449b w54ab w35ba r6699 r5798 y7598 w8a w97 wa6 wb5 gc1e4 gB4d5',
    hammer:'W42c6 W21a5 W35c7 w2353 y85a8 b669a b5a7b b3c6d y2d5e',
    bomb:'W53bc W34cc W26da k54bb k35ca k26d9 W62a4 W72a3 w5667 yA1b2 rD1 rD3 yC2e2 yC0c4',
    mountain:'u97b9 u91ab u739d u649d u55ac u39dc u1cee u56bc u68dB w7184 w5365 w8496 w6577 U48aC U3a8d r70b1',
    chart:'u2a4d g678d yA4cd w18 w27 w36 w45 w55 w64 w73 w82 w91 y91d2 yd2d5',
    axe:'b7a9c b698a b5889 b7aab b9acd bBcde W1296 W3288 w2464 w1596 W8287 W94a6 y6466',
    cup:'y13e6 k24d5 y41b7 y58a8 y6989 y7a8c Y5bbC y3cdd w5276 w4272 r7697',
    car:'u4268 u34a6 u46d9 u69da u28da u1aeb w5476 w94b6 y29 yD9 k3c5d kAcCd W4c Wbc',
    elephant:'W33c9 W51ba W747e W29ac W3a5d W9acd Wc8dd p4588 w5383 kB5 wA8e8',
    bus:'y23dc y15eb k35cb u2457 u6487 u94b7 uc4d7 y18eb k3b5d kAbcd w4c wBc r19',
    dino:'g7289 g729c g82e6 g68ac g38ab g27 g16 g15 g4c6d g9cbd kB3 kA5e5 wB6 wD6 gA8c9',
    tank:'g3778 g4699 g74e5 g39ba g28ca W2bdD k3bcC w3c w6c w9c wCc g52a3',
    whale:'u55bD u36Cb u18eA u16 u26 uE5 uD6 w5abC w9a kB8 u71 u52 u92 u63 u84',
    plane:'w718e w639d w56a8 w47b9 w38ca w29da w18ea k2a4a kBada u7487 U68 u99',
    rocket:'w718b w528a w44b9 w32c8 r7183 r2a4d rBadD u6587 U7698 y6a9d o7c8e',
    earth:'u42bd u34cb u26da g4376 g3597 g36a8 g788a g5a8c g6b7d gA2b5 gc6da w53a3 w59',
    pull:'W11e2 p3248 pB2c8 p48b9 u6aad u79bd y65a7 k75 k95 u5a6e u9aae',
    king:'y13e4 y22 yD2 y61a1 p3589 pB5cb p38c9 u6aad p6587 r7b8d',
    pulley:'W708e W28d9 y53a8 k6477 w44 wB4 w3999 W3a4d Wbbcc w5bbd',
    rack:'W22dd k33cc w22d2 W1d4e Wbdee y37c8 r355a rA5ca k65a6 y47b8',
    scroll:'y32bb y51c5 y34Cc Y4589 w43a3 b57a7 b59a9 y2bce Y1cce w3c9c',
    wing:'u23c5 u8497 u63b9 u47aa u39cb u6b8c U47b8 w12 w2354 w3375 w5597 w76a8',
    anchor:'W62a5 k7374 w769c w58a8 W29 W2a W3b W4c W5c W6d9d WAc WBc WCb WDa WD9 w788d y18 y2a yD9 W3bab W2a4a wBada',
    lateral:'p6285 p28d8 u679c u5b6e u9bae W152a Wc5da p28d8 u679c',
    leg:'g51a4 g53a8 g38a9 g2a8c g4cdD w6484 w49aB W5dad',
    coaster:'W223d W25 W36 W47 W58 W69 W7a W8a W9a Wa9 Wb8 Wc7 Wd6 u1345 u87ba W1dbe',
    dumbbell:'W17e8 U159a k359a W17e8 U15 U1a Ue5 Uea u336c u93cc W45b8 k55a6 W48b8 U33 U3c U93 U9c w4363 w93c3',
    gear:'W628d W26d9 W34cb W43bc W23 W32 Wc2 Wd3 W2c W3d Wcd Wdc k56a9 k65aa w7383 w47 wC7',
    bird:'y42a9 y33ba y2a8b o37a9 k94 oB5e6 y1598 o2a4b b5b6d b9bad w5484',
    owl:'b22ca b38cd b52bC b11 bE1 b23d4 y3569 y95C9 k4677 kA6b7 o7899 w5566 wA6b6 y4c yBc',
    lunch:'b32cc y24d6 g27D8 b39cc y2bdc w54 wA4 y63a3',
    tent:'u7182 u6293 u53a5 u44b7 u35c9 u26db u17ec k758b k67ac k59ba y70a1',
    sand:'b21d2 b2cdd w34c6 w5788 w699a w4acb y4677 y7a8b y5bAb y77',
    watch:'b61aE W33cc W25da k44bc k35ca w7488 w7798 y42B3 y4cbD yD7e8',
    month:'u33cb u44bc u2ada w24dc u23d5 k4246 kB2b6 U48 U58 U78 U98 UB8 U4a U6a U8a Uaa rAc',
    cake:'p46ac p18dD w28d9 w4aaB w43 w73 wB3 y42 y72 yB2 r4466 r74 rB4 w36b7 y3C y7C yBC',
    firework:'u7a8e y5589 o21 r32 r43 r92 rB1 gA7 gc9 g28 g19 w72 w57 w96 w76 r6294 r3687 w64a8 y7586 y65a6 yC3 u4a u47 rbb',
    bed:'b22bd k32bc b24dB k34da w4578 u88ca bD6de b2aDb b2c3e p3899',
    bell:'y638b y549a y35bc y2bdc y7d8d w5467 r71a3 r12 rE2',
    undo:'u24b6 u15a6 u26c7 u46d8 u3377 u4278 u5189 k58aa uB7db u9bCc wA6B7',
    swap:'g26c7 gA3 gB4 gC5 gD6 gB8 gB5C7 y3adc y29 y3a y4b y5c y4d y5e y3aac',
    chest:'b32cC b23dB Y24d5 b37cd y26d7 y779a k77 k87 w3374 y2ccc y39 yC9',
    dice:'r33cc r44dd w4566 w7798 w9abb w4a5b wa5b6',
    mirror:'u42b9 u35cb u64ad w5477 w68 w96 u86b9 b9abc bAcde',
    pixel:'u22dd k34cB g4798 g678b g7a8b g89 g99 gA8 gB7 gC6 w7599',
    lock:'W43b8 k55a8 y46bc y36cd k769a k6899 w4263',
    book:'b25dc y13ec w24dA k739B W3688 k47 k67 kB6 kB8 r7b8e',
    brush:'bB2d5 bA4b6 b88a9 b7699 w5a9b u49ac u2bcc u2dcD w5797 b97a8 bA5b6 W699A w6a8a',
    ruler:'y22dd k45bb y4446 k42 k62 k82 kA2 kC2 k24 k26 k28 k2a k2c w3363',
    party:'p4156 y6287 rA4c6 g29db u58ac W79aE k65 k95 w5a kBa',
    gem:'u43bb u2589 u34c9 u16e7 U79D9 U8aaB U7c8d w3595 w46b6 w778b',
    castle:'W32dc k43cb W23de k4394 k57a9 W54a9 k79ae k46 kB6 y54 W7285 W3235 W5255 wb2b5 wd2d5 r71c2',
    mystery:'u43b5 u25c7 k4688 u98bb u78a9 u79aa w7c8d w4262'
  };
  const paints={w:'#fff6d6',W:'#95b1cc',k:'#152036',y:'#ffce52',Y:'#c47429',p:'#ffac8e',b:'#965233',g:'#6bdf89',G:'#229975',u:'#5ebfff',U:'#3960c5',r:'#ff5361',R:'#bb3656',o:'#ff832b'};
  const zones=[
    'r5466 r94a6 r65a6 k7576','r4567 r95b7 r58 rA8','r54a5 r6687 r8697',
    'r3455 ra4c5','r3547 rb5c7','r3648 rb6c8 r37 rc7','r283a rc8da',
    'r596b r99ab','r5a6c r9aac','r5869 r98a9','r4c6d r9cbd','r6688 r9698 k7787','r5494 r6384 r95a5'
  ];
  function anatomy(n) {
    // Highlight a different body region in each mastery family.
    const body='W6182 W7192 W7383 W44b6 W5798 W669a W59aa W5b6d W9bad w4e6e w9ebe W3447 W283a Wb4c7 Wc9da Wc8d8 W7488 W7899 k7a8e';
    return body+' '+zones[n];
  }
  const cache=new Map();
  function icon(a,hidden=false) {
    const key=hidden?'mystery':a.id;
    if(cache.has(key))return cache.get(key);
    const art=hidden?'mystery':a.art;
    const design=art.startsWith('anatomy')?anatomy(+art.slice(7)):sprites[art];
    const pixels=Array.from({length:16},()=>Array(16).fill(''));
    for(const cmd of design.split(/\s+/)){
      if(!paints[cmd[0]] || ![3,5].includes(cmd.length))continue;
      const [x,y,x2=x,y2=y]=[...cmd.slice(1)].map(c=>parseInt(c,16));
      for(let i=y;i<=y2;i++)for(let j=x;j<=x2;j++)pixels[i][j]=cmd[0];
    }
    const paths={};
    const rect=(color,x,y,w,h)=>paths[color]=(paths[color]||'')+'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'z';
    const tier=a.tier;
    const accent=hidden?'#7986a1':tier==null?'#fff':['#de8751','#bed1e5','#ffca42','#6df1d0','#74bfff'][tier];
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const c=pixels[y][x];
      if(!c)continue;
      const k=paints[c];
      const lit=!pixels[y-1]?.[x] || !pixels[y][x-1];
      const shadow=!pixels[y+1]?.[x]||!pixels[y][x+1];
      const color=c==='k'?k:lit?k:shadow?'#'+k.slice(1).replace(/../g,m=>Math.floor(parseInt(m,16)*.68).toString(16).padStart(2,'0')):k;
      rect(color,x+3,y+2,1,1);
    }
    const tierMark=tier==null?'':Array.from({length:tier+1},(_,i)=>`<path fill="${accent}" d="M${10-2*tier+4*i} 19h2v2h-2z"/>`).join('');
    const frame=tier==null?'':`<path fill="${accent}" d="M1 4h1v12H1zM20 4h1v12h-1zM3 1h4v1H3zM15 1h4v1h-4z"/>`;
    const svg=`<svg class="award-icon" aria-hidden="true" viewBox="0 0 22 22" shape-rendering="crispEdges">${frame}${Object.entries(paths).map(([c,d])=>`<path fill="${c}" d="${d}"/>`).join('')}${tierMark}</svg>`;
    cache.set(key,svg);return svg;
  }
  return {icon};
})();
if(typeof module!=='undefined')module.exports=AwardArt;
