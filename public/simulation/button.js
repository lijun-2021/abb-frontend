function stop_play() {
    // 停止演化
    clearTimeout(timer)
    setTimeout(function () {
      start(svg);
      update(svg, g1);
  
    }, token_v * 2);
  }
  
 
  