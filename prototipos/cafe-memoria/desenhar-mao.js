const fingers = [
  { joints:[0,1,2,3,4], color:"#ffb564" },
  { joints:[5,6,7,8], color:"#ff8176" },
  { joints:[9,10,11,12], color:"#dcafff" },
  { joints:[13,14,15,16], color:"#91e1fc" },
  { joints:[17,18,19,20], color:"#82ebba" },
];
const tips = new Set([4,8,12,16,20]);

export function drawSkeleton(pen, hand, width, height) {
  const points = hand.map(({x,y}) => [(1-x)*width,y*height]);
  const unit = Math.max(1,width/640);
  function trace(joints, color, size) {
    pen.beginPath();
    pen.moveTo(...points[joints[0]]);
    joints.slice(1).forEach(index => pen.lineTo(...points[index]));
    pen.strokeStyle = color;
    pen.lineWidth = size*unit;
    pen.stroke();
  }
  pen.save();
  pen.lineCap = pen.lineJoin = "round";
  trace([0,1,5,9,13,17,0],"#181022a8",2);
  pen.fillStyle = "#24173254";
  pen.fill();
  const chains = [{joints:[0,5,9,13,17,0],color:"#f0d9ff"}, ...fingers];
  for (const {joints,color} of chains) {
    trace(joints,"#160f20",6);
    trace(joints,color,2.7);
  }
  for (const {joints,color} of fingers) {
    for (const index of joints) {
      const radius = (index === 0 ? 5.2 : tips.has(index) ? 4.5 : 3.2)*unit;
      pen.beginPath();
      pen.arc(...points[index],radius,0,Math.PI*2);
      pen.fillStyle = index === 0 ? "#fff5e4" : color;
      pen.fill();
      pen.strokeStyle = "#160f20";
      pen.lineWidth = 1.3*unit;
      pen.stroke();
    }
  }
  pen.restore();
}
