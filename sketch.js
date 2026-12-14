(() => {
  const dialog=document.querySelector('#sketch');
  const pad=dialog.querySelector('canvas');
  const brush=pad.getContext('2d',{willReadFrequently:true});
  const input=dialog.querySelector('input');
  const undo=dialog.querySelector('.undo');
  const clear=dialog.querySelector('.clear');
  const launch=dialog.querySelector('.render-sketch');
  const colors=[...dialog.querySelectorAll('.pigments button')];
  const paints=['#b49cff','#d8ff72','#ff79bc'];
  const {width,height}=pad;
  let lines=[], pigment=0, active=null;
  function paint(){
    const word=input.value.trim();
    const filled=!!word||!!lines.length;
    undo.disabled=lines.length===0 || !!word;
    clear.disabled=launch.disabled=!filled;
    dialog.querySelector('.pad-empty').hidden=filled;
    brush.clearRect(0,0,width,height);
    brush.fillStyle=brush.strokeStyle=paints[pigment];
    brush.lineWidth=26;
    brush.lineJoin=brush.lineCap='round';
    if(word){
      brush.textBaseline='middle';
      brush.textAlign='center';
      const font='px "Segoe UI", Arial, sans-serif';
      brush.font='bold 360'+font;
      const size=Math.min(360,360*820/Math.max(1,brush.measureText(word).width));
      brush.font='bold '+size+font;
      brush.fillText(word,width*.5,height*.48);
    }else for(const line of lines){
      brush.beginPath();
      brush.moveTo(line[0].x,line[0].y);
      for(const p of line)brush.lineTo(p.x+.01,p.y);
      brush.stroke();
    }
  }
  function sample(e){
    const r=pad.getBoundingClientRect();
    return {x:Math.max(0,Math.min(width,(e.clientX-r.left)*width/r.width)),
      y:Math.max(0,Math.min(height,(e.clientY-r.top)*height/r.height))};
  }
  pad.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    input.blur();
    input.value='';
    active=[sample(e)];
    lines.push(active);
    pad.setPointerCapture(e.pointerId);
    paint();
  });
  pad.addEventListener('pointermove',e=>{
    if(!active||!pad.hasPointerCapture(e.pointerId))return;
    for(const ev of e.getCoalescedEvents?.()||[e])active.push(sample(ev));
    paint();
  });
  pad.addEventListener('pointerup',e=>{
    if(active&&e.isPrimary){active.push(sample(e));paint()}
  });
  pad.addEventListener('lostpointercapture',()=>active=null);
  input.addEventListener('input',paint);
  colors.forEach((btn,i)=>btn.addEventListener('click',()=>{
    pigment=i; colors.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    paint();
  }));
  clear.addEventListener('click',()=>{lines=[];input.value='';paint()});
  undo.addEventListener('click',()=>{lines.pop();paint()});
  function render(){
    if(launch.disabled)return;
    const img=brush.getImageData(0,0,width,height).data;
    let x1=width,x2=0,y1=height,y2=0;
    const samples=[];
    for(let y=0;y<height;y+=2)for(let x=0;x<width;x+=2){
      if(img[(y*width+x)*4+3]<70)continue;
      x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);
      samples.push(y*width+x);
    }
    if(!samples.length)return;
    const scale=Math.min(1.96/(x2-x1+1),1.57/(y2-y1+1));
    const points=new Float32Array(samples.length*2);
    samples.forEach((value,i)=>{
      points[i*2]=(value%width-(x1+x2)/2)*scale;
      points[i*2+1]=(Math.floor(value/width)-(y1+y2)/2)*scale;
    });
    dialog.close();
    document.dispatchEvent(new CustomEvent('sculpt',{detail:{points,color:[0,1,3][pigment]}}));
  }
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)render()});
  launch.addEventListener('click',render);
  document.querySelector('.make').addEventListener('click',()=>dialog.showModal());
  dialog.querySelector('.sketch-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  paint();
})();
