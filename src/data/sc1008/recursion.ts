import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

export const recursion: TopicContent = {
  know: [
    "Identify the base case and the recursive case, and explain why both are needed",
    "Trace a recursive function by hand, including output printed after the call",
    "Write recursive functions on numbers, arrays and strings",
    "Return the result, or pass it back through a pointer parameter",
    "Convert between recursive and iterative versions and compare them",
  ],
  steps: [
    {
      title: "Base case and recursive case",
      body: [
        "A recursive function calls itself on a **smaller** version of the same problem. It needs two parts:",
        "- **Base case**: an input simple enough to answer directly, with no further call.",
        "- **Recursive case**: do a little work, and call itself on something closer to the base case.",
        "For factorial: 0! = 1 is the base case, and n! = n × (n − 1)! is the recursive case.",
        "Without a base case, or with calls that never reach it, the function calls itself until the program runs out of stack memory and crashes.",
      ],
      example: {
        code: c`#include <stdio.h>

int factorial(int n)
{
    if (n == 0)
        return 1;
    return n * factorial(n - 1);
}

int main()
{
    printf("%d\n", factorial(5));
    return 0;
}`,
        tryThis: "Call factorial(-1). Which base case would make it safe?",
      },
      task: {
        prompt: ["Write a recursive `sumTo()` that returns 1 + 2 + ... + n (n is at least 1)."],
        starter: c`#include <stdio.h>

int sumTo(int n)
{
    /* Write your code here */
    return 0;
}

int main()
{
    int n;
    scanf("%d", &n);
    printf("%d\n", sumTo(n));
    return 0;
}`,
        solution: c`#include <stdio.h>

int sumTo(int n)
{
    if (n == 1)
        return 1;
    return n + sumTo(n - 1);
}

int main()
{
    int n;
    scanf("%d", &n);
    printf("%d\n", sumTo(n));
    return 0;
}`,
        tests: [["5", "15"], ["1", "1"], ["100", "5050"]],
        hints: ["Base case: n is 1.", "The sum up to n is n plus the sum up to n - 1."],
        rules: [{ re: /\b(for|while|do)\b/, not: true, msg: "Use recursion, not a loop." }],
      },
    },
    {
      title: "Tracing calls",
      body: [
        "Each call has its own copies of the parameters and local variables. A call waits until the call it made has returned, so the calls finish in reverse order: the last one started is the first to finish.",
        "Where a statement sits relative to the recursive call decides when it runs:",
        "- **Before** the call: on the way down, in the order the calls are made.",
        "- **After** the call: on the way back up, in reverse order.",
        "To trace on paper, indent one level for each call and write the return value where the call ends.",
      ],
      example: {
        code: c`#include <stdio.h>

void trace(int n)
{
    if (n == 0)
        return;
    printf("down %d\n", n);
    trace(n - 1);
    printf("up %d\n", n);
}

int main()
{
    trace(3);
    return 0;
}`,
        tryThis: "Write the six lines you expect before you run it.",
      },
      task: {
        prompt: ["Write a recursive `printBinary()` that prints a positive integer in binary. For `6` print `110`."],
        starter: c`#include <stdio.h>

void printBinary(int n)
{
    /* Write your code here */
}

int main()
{
    int n;
    scanf("%d", &n);
    printBinary(n);
    printf("\n");
    return 0;
}`,
        solution: c`#include <stdio.h>

void printBinary(int n)
{
    if (n > 1)
        printBinary(n / 2);
    printf("%d", n % 2);
}

int main()
{
    int n;
    scanf("%d", &n);
    printBinary(n);
    printf("\n");
    return 0;
}`,
        tests: [["6", "110"], ["1", "1"], ["10", "1010"], ["255", "11111111"]],
        hints: ["n % 2 gives the last binary digit, and n / 2 is the rest of the number.", "The earlier digits must come out first, so print n % 2 after the recursive call."],
        rules: [{ re: /\b(for|while|do)\b/, not: true, msg: "Use recursion, not a loop." }],
      },
    },
    {
      title: "Recursion on arrays",
      body: [
        "Think of an array of n elements as one element plus an array of n − 1 elements. There are two ways to split it:",
        "- Take the **last** element: use `ar[n - 1]` and recurse with `f(ar, n - 1)`.",
        "- Take the **first** element: use `ar[0]` and recurse with `f(ar + 1, n - 1)`, which passes the address of the second element.",
        "The base case is usually n == 0 (nothing left) or n == 1 (one element).",
      ],
      example: {
        code: c`#include <stdio.h>

int sumLast(int ar[], int n)
{
    if (n == 0) return 0;
    return ar[n - 1] + sumLast(ar, n - 1);
}

int sumFirst(int *ar, int n)
{
    if (n == 0) return 0;
    return *ar + sumFirst(ar + 1, n - 1);
}

int main()
{
    int ar[4] = {1, 2, 3, 4};
    printf("%d %d\n", sumLast(ar, 4), sumFirst(ar, 4));
    return 0;
}`,
      },
      task: {
        prompt: ["Write a recursive `rMax()` that returns the largest element of an array of n elements (n is at least 1)."],
        starter: c`#include <stdio.h>

int rMax(int ar[], int n)
{
    /* Write your code here */
    return 0;
}

int main()
{
    int ar[20], n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &ar[i]);
    printf("%d\n", rMax(ar, n));
    return 0;
}`,
        solution: c`#include <stdio.h>

int rMax(int ar[], int n)
{
    int rest;
    if (n == 1)
        return ar[0];
    rest = rMax(ar, n - 1);
    return ar[n - 1] > rest ? ar[n - 1] : rest;
}

int main()
{
    int ar[20], n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &ar[i]);
    printf("%d\n", rMax(ar, n));
    return 0;
}`,
        tests: [["4\n3 9 2 5", "9"], ["1\n-7", "-7"], ["3\n-4 -2 -8", "-2"], ["5\n1 2 3 4 5", "5"]],
        hints: ["With one element, that element is the maximum.", "Otherwise compare ar[n - 1] with the maximum of the first n - 1 elements.", "Store the recursive result in a variable so you do not call the function twice."],
        rules: [{ re: /rMax\s*\([^)]*\)\s*\{[^}]*\b(for|while)\b/, not: true, msg: "Use recursion inside rMax(), not a loop." }],
      },
    },
    {
      title: "Passing the result by pointer",
      body: [
        "A recursive function can also be `void` and pass its answer back through `int *result`.",
        "The base case stores the starting value. In the recursive case, let the recursive call fill in *result for the smaller problem first, then add this call's part.",
        "Pass `result` on as it is. It is already an address, so do not write &result.",
      ],
      example: {
        code: c`#include <stdio.h>

void rSum(int n, int *result)
{
    if (n == 0)
        *result = 0;
    else {
        rSum(n - 1, result);
        *result += n;
    }
}

int main()
{
    int r;
    rSum(4, &r);
    printf("%d\n", r);
    return 0;
}`,
      },
      task: {
        prompt: ["Write a recursive `rCountDigits()` that passes back the number of digits in a non-negative integer."],
        starter: c`#include <stdio.h>

void rCountDigits(int n, int *result)
{
    /* Write your code here */
}

int main()
{
    int n, r = -1;
    scanf("%d", &n);
    rCountDigits(n, &r);
    printf("%d\n", r);
    return 0;
}`,
        solution: c`#include <stdio.h>

void rCountDigits(int n, int *result)
{
    if (n < 10)
        *result = 1;
    else {
        rCountDigits(n / 10, result);
        *result += 1;
    }
}

int main()
{
    int n, r = -1;
    scanf("%d", &n);
    rCountDigits(n, &r);
    printf("%d\n", r);
    return 0;
}`,
        tests: [["1234", "4"], ["0", "1"], ["10", "2"], ["7", "1"]],
        hints: ["A number below 10 has one digit. That also covers 0.", "Call it with n / 10, then add 1 to *result."],
        rules: [{ re: /\b(for|while|do)\b/, not: true, msg: "Use recursion, not a loop." }],
      },
    },
    {
      title: "Recursive versus iterative",
      body: [
        "Anything recursive can also be written with a loop. The base case becomes the loop's stopping condition, and the parameters become variables updated on each pass.",
        "- Recursion often mirrors the problem's definition, so it is shorter and easier to get right.",
        "- Each call uses extra memory and time, so a loop is usually more efficient.",
        "- Some recursive functions repeat work. `fib(n - 1) + fib(n - 2)` computes the same values again and again, and the number of calls grows very quickly.",
      ],
      example: {
        code: c`#include <stdio.h>

int calls = 0;

int fib(int n)
{
    calls++;
    if (n <= 1)
        return n;
    return fib(n - 1) + fib(n - 2);
}

int main()
{
    int r = fib(20);
    printf("fib(20) = %d using %d calls\n", r, calls);
    return 0;
}`,
        tryThis: "Try fib(25). The number of calls grows about as fast as the answer.",
      },
      task: {
        prompt: ["Write an **iterative** `fib()` with fib(0) = 0 and fib(1) = 1. It must handle fib(40) quickly."],
        starter: c`#include <stdio.h>

int fib(int n)
{
    /* Write your code here */
    return -1;
}

int main()
{
    int n;
    scanf("%d", &n);
    printf("%d\n", fib(n));
    return 0;
}`,
        solution: c`#include <stdio.h>

int fib(int n)
{
    int a = 0, b = 1, i;
    for (i = 0; i < n; i++) {
        int next = a + b;
        a = b;
        b = next;
    }
    return a;
}

int main()
{
    int n;
    scanf("%d", &n);
    printf("%d\n", fib(n));
    return 0;
}`,
        tests: [["0", "0"], ["1", "1"], ["10", "55"], ["40", "102334155"]],
        hints: ["Keep the last two values, a = 0 and b = 1.", "On each pass, (a, b) becomes (b, a + b)."],
        rules: [{ re: /return[^;]*\bfib\s*\(/, not: true, msg: "Use a loop here, not recursion." }],
      },
    },
  ],
  questions: [
    { kind: "output", code: c`int f(int n) {
    if (n <= 1) return 1;
    return n * f(n - 2);
}
int main() {
    printf("%d", f(7));
    return 0;
}`, answer: "105", why: "7 * 5 * 3 * 1 = 105." },
    { kind: "output", code: c`void p(int n) {
    if (n == 0) return;
    p(n - 1);
    printf("%d", n);
}
int main() {
    p(4);
    return 0;
}`, answer: "1234", why: "The print comes after the call, so the deepest call prints first." },
    { kind: "output", code: c`void p(int n) {
    if (n > 0) {
        printf("%d", n);
        p(n - 2);
        printf("%d", n);
    }
}
int main() {
    p(5);
    return 0;
}`, answer: "531135", why: "5, 3 and 1 print on the way down, then 1, 3 and 5 on the way back." },
    { kind: "output", code: c`int g(int a, int b) {
    if (b == 0) return a;
    return g(b, a % b);
}
int main() {
    printf("%d", g(48, 18));
    return 0;
}`, answer: "6", why: "g(48, 18), g(18, 12), g(12, 6), g(6, 0). This is Euclid's algorithm." },
    { kind: "output", code: c`int m(char *s) {
    if (*s == '\0') return 0;
    return (*s == 'a') + m(s + 1);
}
int main() {
    printf("%d", m("banana"));
    return 0;
}`, answer: "3", why: "Each call adds 1 if its character is 'a', then moves to the next one." },
    { kind: "output", code: c`int f(int n) {
    if (n < 10) return n;
    return f(n / 10) + n % 10;
}
int main() {
    printf("%d", f(5038));
    return 0;
}`, answer: "16", why: "It adds the digits: 5 + 0 + 3 + 8." },
    { kind: "mcq", prompt: "What happens when this runs?", code: c`int f(int n) {
    return n + f(n - 1);
}`, options: ["It never stops calling itself and runs out of stack memory", "It returns 0", "It does not compile", "It returns the sum from 1 to n"], answer: 0, why: "There is no base case, so the calls never end." },
    { kind: "mcq", prompt: "`int f(int n) { if (n == 0) return 0; return 1 + f(n - 2); }` For which argument does it fail to stop properly?", options: ["`f(5)`", "`f(4)`", "`f(0)`", "`f(10)`"], answer: 0, why: "Odd values go 5, 3, 1, -1 and jump past the base case. n <= 0 would fix it." },
    { kind: "mcq", prompt: "Which recursive call processes the rest of an array after its first element?", options: ["`f(ar + 1, n - 1)`", "`f(ar[1], n - 1)`", "`f(ar, n)`", "`f(ar + 1, n)`"], answer: 0, why: "ar + 1 is the address of the second element, and one element fewer remains." },
    { kind: "mcq", prompt: "Which is usually a disadvantage of recursion compared with a loop?", options: ["Each call uses extra stack memory and time", "It cannot return a value", "It only works on integers", "It always needs a global variable"], answer: 0, why: "Every unfinished call keeps its own parameters and local variables in memory." },
  ],
  cards: [
    { front: "Two parts of every recursive function", back: "A base case that returns without a further call, and a recursive case that moves towards the base case." },
    { front: "What happens without a reachable base case?", back: "The calls never end, and the program crashes with a stack overflow." },
    { front: "When does code placed after the recursive call run?", back: "As the calls return, so in reverse order: the deepest call runs it first." },
    { front: "Recursive factorial", back: "The base case is 0! = 1.", code: "int fact(int n)\n{\n    if (n == 0) return 1;\n    return n * fact(n - 1);\n}" },
    { front: "Two ways to split an array for recursion", back: "Last element: ar[n - 1] and f(ar, n - 1). First element: ar[0] and f(ar + 1, n - 1)." },
    { front: "How does a void recursive function give back a result?", back: "Through a pointer parameter. The base case sets *result, and each level updates it after the recursive call." },
    { front: "Recursion versus iteration", back: "Recursion is often shorter and closer to the definition. Iteration usually uses less memory and time." },
    { front: "Why is the simple recursive fib(n) slow?", back: "fib(n - 1) and fib(n - 2) recompute the same values many times over." },
  ],
  problems: [
    {
      slug: "r-count-array",
      title: "rCountArray",
      difficulty: "medium",
      official: "Sample C question 4",
      statement: ["Write a **recursive** function `rCountArray()` that returns how many times the integer `a` appears in an array of n integers, where n is at least 1."],
      starter: c`#include <stdio.h>
#define SIZE 20

int rCountArray(int array[], int n, int a);

int main()
{
    int array[SIZE];
    int index, count, target, size;

    printf("Enter array size: \n");
    scanf("%d", &size);
    printf("Enter %d numbers: \n", size);
    for (index = 0; index < size; index++)
        scanf("%d", &array[index]);
    printf("Enter the target number: \n");
    scanf("%d", &target);
    count = rCountArray(array, size, target);
    printf("rCountArray(): %d\n", count);
    return 0;
}

int rCountArray(int array[], int n, int a)
{
    /* Write your code here */
    return -1;
}`,
      solution: c`#include <stdio.h>
#define SIZE 20

int rCountArray(int array[], int n, int a);

int main()
{
    int array[SIZE];
    int index, count, target, size;

    printf("Enter array size: \n");
    scanf("%d", &size);
    printf("Enter %d numbers: \n", size);
    for (index = 0; index < size; index++)
        scanf("%d", &array[index]);
    printf("Enter the target number: \n");
    scanf("%d", &target);
    count = rCountArray(array, size, target);
    printf("rCountArray(): %d\n", count);
    return 0;
}

int rCountArray(int array[], int n, int a)
{
    int here = array[n - 1] == a;
    if (n == 1)
        return here;
    return here + rCountArray(array, n - 1, a);
}`,
      tests: [
        ["10\n1 2 3 4 5 5 6 7 8 9\n5", "Enter array size:\nEnter 10 numbers:\nEnter the target number:\nrCountArray(): 2"],
        ["5\n1 2 3 4 5\n8", "Enter array size:\nEnter 5 numbers:\nEnter the target number:\nrCountArray(): 0"],
        ["1\n5\n5", "Enter array size:\nEnter 1 numbers:\nEnter the target number:\nrCountArray(): 1"],
        ["7\n1 2 3 3 4 3 3\n3", "Enter array size:\nEnter 7 numbers:\nEnter the target number:\nrCountArray(): 4"],
      ],
      hints: ["Base case: with one element, return 1 if it equals a, otherwise 0.", "Otherwise check one element and add the count for the other n - 1."],
      rules: [{ re: /return[^;]*rCountArray\s*\(|=\s*rCountArray\s*\([^;]*-\s*1/, msg: "rCountArray() must call itself." }],
    },
    {
      slug: "r-power",
      title: "Recursive power",
      difficulty: "easy",
      statement: ["Write a recursive `power()` that returns x to the power n, for n at least 0. For `2 10` print `1024`."],
      starter: c`#include <stdio.h>

int power(int x, int n)
{
    /* Write your code here */
    return 0;
}

int main()
{
    int x, n;
    scanf("%d %d", &x, &n);
    printf("%d\n", power(x, n));
    return 0;
}`,
      solution: c`#include <stdio.h>

int power(int x, int n)
{
    if (n == 0)
        return 1;
    return x * power(x, n - 1);
}

int main()
{
    int x, n;
    scanf("%d %d", &x, &n);
    printf("%d\n", power(x, n));
    return 0;
}`,
      tests: [["2 10", "1024"], ["5 0", "1"], ["-3 3", "-27"], ["1 100", "1"]],
      hints: ["Anything to the power 0 is 1."],
      rules: [{ re: /\b(for|while|do)\b/, not: true, msg: "Use recursion, not a loop." }],
    },
    {
      slug: "r-reverse-string",
      title: "Reverse a string recursively",
      difficulty: "medium",
      statement: ["Write a recursive `rReverse()` that **prints** a word in reverse, without loops and without strlen(). For `stop` print `pots`."],
      starter: c`#include <stdio.h>

void rReverse(char *s)
{
    /* Write your code here */
}

int main()
{
    char s[80];
    scanf("%s", s);
    rReverse(s);
    printf("\n");
    return 0;
}`,
      solution: c`#include <stdio.h>

void rReverse(char *s)
{
    if (*s == '\0')
        return;
    rReverse(s + 1);
    printf("%c", *s);
}

int main()
{
    char s[80];
    scanf("%s", s);
    rReverse(s);
    printf("\n");
    return 0;
}`,
      tests: [["stop", "pots"], ["a", "a"], ["recursion", "noisrucer"]],
      hints: ["The base case is the empty string: *s is '\\0'.", "Print the current character after dealing with the rest of the string."],
      rules: [{ re: /\b(for|while|do)\b|strlen/, not: true, msg: "Use recursion only: no loops and no strlen()." }],
    },
  ],
};
