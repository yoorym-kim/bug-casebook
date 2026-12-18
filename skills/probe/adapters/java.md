# Java 어댑터 (개발 중 · 실행 검증 안 됨)

> 이 어댑터는 JDK가 없는 환경에서 작성해서 **한 번도 실행해 보지 못했어요.** 아래 명령은 `jdb` 문서에 있는 방식을 따른 것이고, 동작을 보증하지 않아요. JDK를 설치해 검증하면 이 안내를 지울 거예요.

## 전제 확인
`jdb -version` 과 `javac -version` 을 먼저 실행한다. 없으면 "JDK가 없어서 Java 검증은 못 해요"라고 알리고 로그 삽입 방식만 제안한다.

## 1순위: `jdb` (JDK에 포함된 명령줄 디버거)
디버그 정보가 있게 컴파일한다: `javac -g <파일>.java`

**중단점에서 값 보기**
```
printf 'stop at <클래스>:<줄>\nrun\nprint <변수>\nlocals\nwhere\nquit\n' | timeout 120 jdb -classpath <클래스 폴더> <메인 클래스> [인자...]
```
**처리되지 않은 예외에서 보기**
```
printf 'catch uncaught java.lang.Exception\nrun\nwhere\nlocals\nquit\n' | timeout 120 jdb -classpath <클래스 폴더> <메인 클래스>
```
예외 종류를 알면 `catch uncaught <예외 클래스 전체 이름>` 으로 좁힌다.

## 2순위: 로그 줄 삽입
`node probe.js add <파일>.java <줄> 'System.out.println("DBG " + <식>);'` 로 넣고 다시 컴파일·실행해 `DBG` 줄을 읽는다. 끝나면 반드시 `restore`.

## 주의
- Maven·Gradle 프로젝트는 빌드 명령(`mvn -q compile`, `gradle classes`)으로 클래스 폴더를 만든 뒤 `-classpath`에 준다.
- 출력 형식이 JDK 버전마다 달라서, 값을 읽을 때 출력 원문을 사건 파일에 그대로 남긴다.
- 동작이 기대와 다르면 추측해서 판정하지 말고 `불충분`으로 기록한다.
