// Camada fina Tradutor (AGPL-3.0-only): controle Bluetooth pareado no sistema
// via Gamepad API, seis botoes, sem alterar a logica do TuxMath JS Afrikalan.
// 1 atira (Enter) 2 apaga (Backspace) 3 menos (-) 4 atira 5 pausa (Esc) 6 retoma (Enter)
(function () {
  var mapa = [13, 8, 109, 13, 27, 13];
  var anterior = [];
  function tecla(kc) {
    var e = new KeyboardEvent('keydown', { bubbles: true });
    Object.defineProperty(e, 'keyCode', { value: kc });
    Object.defineProperty(e, 'which', { value: kc });
    document.dispatchEvent(e);
  }
  function loop() {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i]; if (!p) continue;
      for (var b = 0; b < 6 && b < p.buttons.length; b++) {
        var pressed = !!p.buttons[b].pressed;
        if (pressed && !anterior[b]) tecla(mapa[b]);
        anterior[b] = pressed;
      }
    }
    requestAnimationFrame(loop);
  }
  if (navigator.getGamepads) requestAnimationFrame(loop);
})();
