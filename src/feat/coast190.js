// A long, shallow illustration designed for the 26 px rail above the pieces.
// The central third is quiet so the real, localised club name stays legible.
export function coastRail(night) {
  const warm=night?'#ffcd8c':'#fff1af';
  const tower=(x,y,i)=>'<g transform="translate('+x+' '+y+')"><rect width="15" height="32" fill="'+(i%2?'#192b54':'#253b5c')+'"/><path d="M0 31V0h5v31" fill="#496b86"/><path stroke="'+warm+'" stroke-width="2.5" stroke-dasharray="3 3" d="M8 4h6M8 9h6M8 19h6"/></g>';
  return '<svg viewBox="0 0 720 56" class="coast190" preserveAspectRatio="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+
    '<defs><linearGradient id="td190-sky" x2="0" y2="1">'+
    (night?'<stop stop-color="#0c2259"/><stop offset=".64" stop-color="#84529a"/><stop offset="1" stop-color="#f2a57b"/>':
     '<stop stop-color="#2f87ba"/><stop offset=".5" stop-color="#96dedf"/><stop offset="1" stop-color="#ffd899"/>')+
    '</linearGradient><linearGradient id="td190-sea" x2="0" y2="1"><stop stop-color="#319db0"/><stop offset="1" stop-color="#10264b"/></linearGradient></defs>'+
    '<path fill="url(#td190-sky)" d="M0 0H720V43H0Z"/>'+
    '<g fill="'+warm+'"><circle cx="144" cy="21" r="27" opacity=".12"/><circle cx="144" cy="21" r="19" opacity=".18"/><circle cx="144" cy="21" r="13"/></g>'+
    (night?'<g fill="#fffadc">'+Array.from({length:43},(_,i)=>'<circle cx="'+((i*61+27)%720)+'" cy="'+((i*13+2)%28)+'" r="'+(i%3?.85:1.4)+'"/>').join('')+'</g>':'')+
    '<path fill="#fff3d6" opacity=".42" d="M88 20h54l-14-3H96Zm450-7h77l-33-3h-28Z"/>'+
    '<path fill="#39547c" d="M0 30Q72 24 135 39L305 35 480 31 720 22V41H0Z"/>'+
    [17,10,22,8,14,24].map((y,i)=>tower(10+i*17,y,i)).join('')+
    '<path fill="#142a51" d="M0 37H720V43H0Z"/><path fill="url(#td190-sea)" d="M0 40H720V56H0Z"/>'+
    '<g class="c190-water" stroke="'+warm+'" stroke-width="2" stroke-linecap="round"><path d="M124 42h41m-33 4h19m3 1h6m-22 4h14m-35-5h5m-19 3h6m464-5h40m-34 5h16m69-3h16m-22 5h8M22 43h20m7 0h9"/></g>'+
    '<g class="c190-sail" transform="translate(600 42)"><path fill="#0d1c44" d="M-26-3h52L16 4h-31Z"/><path stroke="#683422" stroke-width="2" d="M0-35V0"/><path fill="#fff9d8" d="M-2-34Q-11-15-23-6H-2Z"/><path fill="#ffc56c" d="M2-28L21-6H2Z"/><path d="M1-36l13 3-13 4Z" fill="#ff635d"/></g>'+
    '<path fill="#162746" d="M633 42Q644 35 662 34L704 30L720 19V45Z"/>'+
    '<path fill="#ffeed6" d="M657 36L660 12H671L674 36Z"/><path fill="#f7664b" d="M658 28l1-7h13l1 7ZM656 13l10-9 10 9Z"/>'+
    '<path fill="#ffe786" d="M662 14h7v5h-7Z"/><path class="c190-lamp" fill="#fff1a1" opacity=".35" d="M664 15l-44-8v10l44 1Z"/>'+
    '<path d="M183 15q5 -3 10 1 3-6 9-5m-31 12q5-2 9 2 2-5 6-5" fill="none" stroke="'+(night?'#fff8da':'#18506a')+'" stroke-width="2.4" stroke-linecap="round"/></svg>';
}
