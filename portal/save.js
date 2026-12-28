/* 일정 파일 저장. 아이폰·아이패드는 파일 주소를 그대로 열어 캘린더 추가 창을 띄우고, 다른 기기는 내려받는다. */
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function saveFile(filename, file) {
  const a = Object.assign(document.createElement('a'), { href: file.url });
  if (!apple) a.download = filename;
  else if (navigator.standalone) a.target = '_blank'; // 홈 화면에서 연 앱은 사파리 창으로 넘긴다
  document.body.append(a); a.click(); a.remove();
}
