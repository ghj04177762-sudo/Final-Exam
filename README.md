# MOMENT

포즈 인식 기반 카메라 웹앱입니다.

## 파일 구성
- `index.html` — 화면 구조 및 외부 라이브러리
- `style.css` — UI 디자인
- `script.js` — 카메라, Teachable Machine 포즈 인식, 필터, 촬영/저장

## GitHub에 올리는 방법
1. GitHub에서 새 Repository를 만듭니다.
2. 이 폴더 안의 `index.html`, `style.css`, `script.js`를 Repository 최상위에 업로드합니다.
3. Repository의 **Settings → Pages**로 이동합니다.
4. **Deploy from a branch**를 선택하고 `main` / `/ (root)`를 지정한 뒤 Save를 누릅니다.
5. 생성된 `https://사용자이름.github.io/저장소이름/` 주소로 접속합니다.

## 중요
- 카메라 권한은 HTTPS 환경(예: GitHub Pages)에서 허용해야 합니다.
- 브라우저/기기 정책에 따라 첫 진입 시 자동 카메라 시작이 차단될 수 있습니다. 이 경우 화면의 **카메라 시작하기**를 눌러 주세요.
- Teachable Machine 모델 URL은 `https://teachablemachine.withgoogle.com/models/wj0Xry7fL/`로 설정되어 있습니다.
- 코드의 클래스 매핑은 `브이`, `볼콕`, `하트`, `꽃받침`, `얼굴 각도`를 기준으로 합니다. 모델의 실제 클래스명이 다르면 `script.js`의 `mapClassToPose()`를 수정해야 합니다.
- 이 버전의 필터는 실시간 색감/톤 효과이며, 얼굴 형태나 피부 결을 AI로 보정하는 기능은 아닙니다.
