import '@material/web/button/filled-button.js';
import '@material/web/button/filled-tonal-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/chips/assist-chip.js';
import '@material/web/dialog/dialog.js';
import '@material/web/divider/divider.js';
import '@material/web/fab/fab.js';
import '@material/web/iconbutton/icon-button.js';
import '@material/web/ripple/ripple.js';
import '@material/web/textfield/outlined-text-field.js';

window.openSearchDialog = async () => {
  await customElements.whenDefined('md-dialog');

  const dialog = document.querySelector('#searchDialog');
  if (!dialog || dialog.open) return;

  await dialog.show();
  document.querySelector('#searchInput')?.focus();
};

window.closeSearchDialog = () => {
  document.querySelector('#searchDialog')?.close();
};
