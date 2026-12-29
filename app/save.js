/* 일정 파일 저장. 아이폰·아이패드는 파일 주소를 그대로 열어 캘린더 추가 창을 띄우고, 다른 기기는 내려받는다.
   날짜를 골라 다시 짠 계획은 미리 만든 파일이 없어 그 자리에서 만든 것(Blob)을 내려받는다. */
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function saveFile(filename, file) {
  const made = file.url ? null : URL.createObjectURL(file), a = Object.assign(document.createElement('a'), { href: file.url || made });
  if (made || !apple) a.download = filename;
  else if (navigator.standalone) a.target = '_blank'; // 홈 화면에서 연 앱은 사파리 창으로 넘긴다
  document.body.append(a); a.click(); a.remove();
  if (made) setTimeout(() => URL.revokeObjectURL(made), 30000);
}
