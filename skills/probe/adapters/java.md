# Java 어댑터 (개발 중 · Gradle 제외 검증됨)

JDK 21(Eclipse Temurin 21.0.13, Windows)에서 아래를 직접 돌려 확인했어요.
- `jdb` 중단점에서 값 보기 (단일 파일, 패키지가 있는 클래스 `com.demo.Calc`)
- `jdb`로 처리되지 않은 예외에서 값 보기 (메인 스레드, 워커 스레드)
- `probe.js`로 로그 줄 삽입 → 컴파일·실행 → 복원 (복원 뒤 원본과 동일)
- 직접 `javac -g -d <폴더>` 로 컴파일한 프로젝트
- Maven 3.9.16 프로젝트: `mvn -q compile` 후 `-classpath target/classes` 로 위 중단점·예외 확인이 동작 (기본 설정으로 디버그 정보 포함)

**확인하지 못한 것**: Gradle 프로젝트, 의존 라이브러리가 있는 Maven 프로젝트, JDK 21 외의 버전, macOS·Linux.

## 전제 확인
`jdb -version` 과 `javac -version` 을 먼저 실행한다. 없으면 "JDK가 없어서 Java 검증은 못 해요"라고 알리고 로그 삽입 방식만 제안한다. 설치 직후에는 새 터미널이 있어야 `PATH`에 잡힐 수 있다.

디버그 정보가 있게 컴파일한다: `javac -g -d <클래스 폴더> <파일>.java` (`-g`가 없으면 `locals`가 값을 못 보여 준다.)

## 1순위: `jdb` (JDK에 포함된 명령줄 디버거)

**중요: 명령을 한꺼번에 흘려 넣으면 안 된다.** `printf '...\nrun\nprint x\n' | jdb` 처럼 `run` 뒤 명령을 바로 이어 주면, 프로그램이 중단점에 도착하기 전에 명령이 먼저 소비돼서 `total = null` 같은 잘못된 값이 나온다(실제로 겪었다). `run` 뒤에 `sleep`을 넣어 기다린다.

**중단점에서 값 보기**
```
( printf 'stop at <클래스>:<줄>\n'; printf 'run\n'; sleep 3; printf 'locals\nwhere\n'; sleep 1; printf 'quit\n' ) | timeout 120 jdb -classpath <클래스 폴더> <메인 클래스> [인자...]
```
`locals`는 메서드 인자와 지역 변수를 모두 보여 준다. 특정 값만 보려면 `print <변수>` 를 `locals` 자리에 쓴다. `Breakpoint hit:` 줄이 출력에 있는지 먼저 확인하고, 없으면 `sleep` 시간을 늘린다.

**처리되지 않은 예외에서 값 보기**
```
( printf 'catch uncaught <예외 클래스 전체 이름>\n'; printf 'run\n'; sleep 3; printf 'where\nlocals\n'; sleep 1; printf 'quit\n' ) | timeout 120 jdb -classpath <클래스 폴더> <메인 클래스>
```
예) `catch uncaught java.lang.ArithmeticException`. `Exception occurred: ... (uncaught)` 줄 뒤에 `where`와 `locals`가 예외가 난 프레임 기준으로 나온다.

예 (실제로 확인한 동작): 빈 배열의 평균을 구하는 예제에서 두 방법 모두 `xs.length = 0`, `total = 0`이 출력돼 "빈 배열이 들어왔다"는 가설을 값으로 확인했다.

**패키지가 있는 클래스**는 클래스 이름을 전체 이름으로 쓴다: `stop at com.demo.Calc:6`, 실행은 `jdb -classpath out com.demo.Main`.

**스레드**: 다른 스레드에서 중단점이 걸리면 프롬프트가 `worker-1[1]`처럼 그 스레드 이름으로 바뀌고 `locals`, `where`는 그 스레드 기준으로 나온다. 어느 스레드인지 모르겠으면 `threads` 로 `(at breakpoint)` 표시를 찾는다. 같은 시험에서 워커 스레드의 예외도 `catch uncaught` 로 잡혀 `a = 10`, `b = 0` 을 읽었다.

## 2순위: 로그 줄 삽입
```
node probe.js add <파일>.java <줄> 'System.out.println("DBG " + <식>);' --root <루트>
javac -g -d <클래스 폴더> <파일>.java && java -cp <클래스 폴더> <메인 클래스>
node probe.js restore --root <루트>
```
출력에서 `DBG` 줄을 읽는다. 끝나면 반드시 `restore` 후 `status`가 `clean`인지 확인한다. 줄을 넣은 뒤에는 줄 번호가 하나씩 밀리므로, 스택트레이스의 줄 번호를 원본과 비교할 때 주의한다.

## 주의
- **Maven**: `mvn -q compile` 로 `target/classes` 를 만든 뒤 `-classpath target/classes` 에 준다(확인함). 의존 라이브러리가 있으면 `mvn dependency:build-classpath -Dmdep.outputFile=cp.txt` 로 얻은 경로를 `-classpath` 에 붙여야 할 것이다(**검증 못 함**).
- **Gradle**: `gradle classes` 후 `build/classes/java/main` 을 `-classpath` 에 주는 방식이 될 것이다(**검증 못 함**). 디버그 정보(`-g`)가 켜져 있는지 빌드 설정에서 확인한다.
- 출력 형식이 JDK 버전마다 달라서, 값을 읽을 때 출력 원문을 트러블슈팅 노트에 그대로 남긴다.
- 동작이 기대와 다르면 추측해서 판정하지 말고 `판단 불가`으로 기록한다.
