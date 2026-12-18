"""bug-casebook 시험용 예제: 빈 리스트로 평균을 구하면 ZeroDivisionError 가 나요."""


def avg(xs):
    total = 0
    for x in xs:
        total += x
    return total / len(xs)


if __name__ == "__main__":
    print(avg([]))
