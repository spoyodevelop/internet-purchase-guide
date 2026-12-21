# 홈쇼핑 주문 연습

간편결제를 쓰지 않는 어머니가 배송지 입력부터 주문 상세에서 입금 계좌를 확인하는 과정까지, 실제 홈쇼핑 세 곳의 주문서 구조로 연습해 볼 수 있는 모바일 웹 도구입니다.

- **배포:** https://internet-purchase-guide.vercel.app
- **1페이지 요약:** [docs/summary.md](docs/summary.md)
- **AI와 의견이 갈린 기록:** [docs/ai-decisions.md](docs/ai-decisions.md)

## 로컬 실행

별도 빌드 없이 정적 파일로 동작합니다. 카카오 우편번호 검색은 `file://`에서 동작하지 않으므로 간단한 로컬 서버로 열어주세요.

```bash
python3 -m http.server 4173
```
