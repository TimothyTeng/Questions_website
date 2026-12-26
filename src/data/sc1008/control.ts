import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

export const control: TopicContent = {
  know: [
    "Write if / else if / else, switch and ?: and spot a missing break",
    "Choose between while, do-while and for, and trace break and continue",
    "Trace nested loops and count iterations",
    "Define, prototype and call functions, including void functions",
    "Explain call by value, local and global scope, and side effects",
    "Use #define constants and macros safely",
  ],
  steps: [
    {
      title: "Branching: if and else",
      body: [
        "Conditions go in parentheses. C treats 0 as false and any other value as true, and comparisons give 1 or 0.",
        "- Relational: < <= > >= == != . Logical: && (and), || (or), ! (not).",
        "- && and || stop as soon as the answer is known. In `n != 0 && 10 / n > 1` the division never happens when n is 0.",
        "- `=` assigns and `==` compares. `if (x = 5)` stores 5 in x and is always true.",
        "- C has no chained comparison. `0 < x < 10` compares the result of 0 < x (0 or 1) with 10, so it is always true. Write `0 < x && x < 10`.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int x = 50;

    if (0 < x < 10)
        printf("chained: in range\n");
    if (0 < x && x < 10)
        printf("&&: in range\n");
    else
        printf("&&: out of range\n");
    return 0;
}`,
        tryThis: "The compiler warns about the first condition. Fix it so both agree.",
      },
      task: {
        prompt: ["Read a mark from 0 to 100 and print its grade: `A` for 80 and above, `B` for 70 to 79, `C` for 60 to 69, `F` below 60. If the mark is outside 0 to 100, print `Invalid`."],
        starter: c`#include <stdio.h>

int main()
{
    int mark;
    scanf("%d", &mark);
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    int mark;
    scanf("%d", &mark);
    if (mark < 0 || mark > 100)
        printf("Invalid\n");
    else if (mark >= 80)
        printf("A\n");
    else if (mark >= 70)
        printf("B\n");
    else if (mark >= 60)
        printf("C\n");
    else
        printf("F\n");
    return 0;
}`,
        tests: [["85", "A"], ["80", "A"], ["79", "B"], ["60", "C"], ["0", "F"], ["101", "Invalid"], ["-1", "Invalid"]],
        hints: ["Check for invalid marks first.", "With else if, reaching the B test already means the mark is below 80."],
      },
    },
    {
      title: "switch and the conditional operator",
      body: [
        "`switch` compares one integer or char value with constant `case` labels. Execution jumps to the matching label and keeps going until a `break`. Without break it falls through into the next case.",
        "Falling through is useful for sharing code between labels, such as `case 'a': case 'A':`. `default` runs when nothing matches.",
        "The conditional operator chooses between two values: `max = (a > b) ? a : b;`",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int day = 6;

    switch (day) {
        case 6:
            printf("Saturday\n");
        case 7:
            printf("Sunday\n");
            break;
        default:
            printf("Weekday\n");
    }
    printf("%s\n", day >= 6 ? "Rest" : "Work");
    return 0;
}`,
        tryThis: "Saturday also prints Sunday. Add the missing break.",
      },
      task: {
        prompt: ["Write a calculator. Read an int, an operator (+ - * /) and another int, such as `6 * 7`, and print the integer result. For any other operator print `Unknown operator`. For division by zero print `Error`."],
        starter: c`#include <stdio.h>

int main()
{
    int a, b;
    char op;
    scanf("%d %c %d", &a, &op, &b);
    switch (op) {
        /* Write your code here */
    }
    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    int a, b;
    char op;
    scanf("%d %c %d", &a, &op, &b);
    switch (op) {
        case '+':
            printf("%d\n", a + b);
            break;
        case '-':
            printf("%d\n", a - b);
            break;
        case '*':
            printf("%d\n", a * b);
            break;
        case '/':
            if (b == 0)
                printf("Error\n");
            else
                printf("%d\n", a / b);
            break;
        default:
            printf("Unknown operator\n");
    }
    return 0;
}`,
        tests: [["6 * 7", "42"], ["9 + 1", "10"], ["3 - 8", "-5"], ["17 / 5", "3"], ["4 / 0", "Error"], ["2 ^ 3", "Unknown operator"]],
        hints: ["Case labels are characters in single quotes: case '+':", "End every case with break."],
      },
    },
    {
      title: "Loops",
      body: [
        "- `for (init; condition; update)` suits counting, when you know the number of repetitions.",
        "- `while (condition)` tests first, so its body may run zero times.",
        "- `do { ... } while (condition);` tests last, so its body always runs at least once. Note the semicolon.",
        "`break` leaves the nearest loop. `continue` skips to the next iteration (in a for loop, the update still runs).",
        "A common bug is a stray semicolon: `for (i = 0; i < 5; i++);` has an empty body, so the block below it runs only once.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int i;

    for (i = 1; i <= 10; i++) {
        if (i % 2 == 0)
            continue;
        if (i > 7)
            break;
        printf("%d ", i);
    }
    printf("\ni = %d\n", i);
    return 0;
}`,
        tryThis: "Predict the final value of i before you run it.",
      },
      task: {
        prompt: ["Read a positive integer and print the sum of its digits. For `4072` print `13`."],
        starter: c`#include <stdio.h>

int main()
{
    int n, sum = 0;
    scanf("%d", &n);
    /* Write your code here */

    printf("%d\n", sum);
    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    int n, sum = 0;
    scanf("%d", &n);
    while (n > 0) {
        sum += n % 10;
        n /= 10;
    }
    printf("%d\n", sum);
    return 0;
}`,
        tests: [["4072", "13"], ["9", "9"], ["1000000", "1"], ["99999", "45"]],
        hints: ["Take the last digit with n % 10, then drop it with n / 10.", "Stop when n reaches 0."],
        rules: [{ re: /\b(while|for)\b/, msg: "Use a loop." }],
      },
    },
    {
      title: "Nested loops",
      body: [
        "For each pass of the outer loop, the inner loop runs from start to finish. Two loops of m and n iterations run the innermost statement m × n times.",
        "For patterns, let the outer loop choose the row, and work out how many symbols that row needs from the row number.",
        "`break` in an inner loop leaves only the inner loop.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int row, col;

    for (row = 1; row <= 3; row++) {
        for (col = 1; col <= 4; col++)
            printf("%4d", row * col);
        printf("\n");
    }
    return 0;
}`,
        tryThis: "%4d pads each number to a width of 4. Change it to %d and see why the width matters.",
      },
      task: {
        prompt: ["Read n and print a triangle in which row r contains the number r repeated r times. For `3`:", "```\n1\n22\n333\n```"],
        starter: c`#include <stdio.h>

int main()
{
    int n;
    scanf("%d", &n);
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    int n, r, k;
    scanf("%d", &n);
    for (r = 1; r <= n; r++) {
        for (k = 0; k < r; k++)
            printf("%d", r);
        printf("\n");
    }
    return 0;
}`,
        tests: [["3", "1\n22\n333"], ["1", "1"], ["5", "1\n22\n333\n4444\n55555"]],
        hints: ["The inner loop runs r times.", "Print the new line after the inner loop, not inside it."],
      },
    },
    {
      title: "Functions and call by value",
      body: [
        "A function definition gives the return type, name and parameters: `int max(int a, int b) { ... }`. Use `void` when nothing is returned.",
        "The compiler reads from top to bottom. A **prototype** such as `int max(int a, int b);` before main() lets you define the function later in the file.",
        "C passes arguments **by value**: each parameter is a local copy. Changing a parameter never changes the caller's variable. (The next topic, pointers, is how you get around this.)",
        "Variables declared in a function are local to it. A variable declared outside every function is **global**, and every function can change it. That is a side effect the caller cannot see from the call, so prefer parameters and return values.",
      ],
      example: {
        code: c`#include <stdio.h>

int calls = 0;            /* global */

int doubleIt(int x);      /* prototype */

int main()
{
    int n = 5;
    printf("returned %d\n", doubleIt(n));
    printf("n is still %d\n", n);
    printf("calls = %d\n", calls);
    return 0;
}

int doubleIt(int x)
{
    x = x * 2;            /* changes the copy only */
    calls++;              /* side effect */
    return x;
}`,
        tryThis: "Declare int calls = 100; inside doubleIt(). The local variable hides the global one.",
      },
      task: {
        prompt: ["Write `isPrime()`, which returns 1 if n is prime and 0 if it is not. main() is written for you."],
        starter: c`#include <stdio.h>

int isPrime(int n);

int main()
{
    int n;
    scanf("%d", &n);
    printf("%s\n", isPrime(n) ? "prime" : "not prime");
    return 0;
}

int isPrime(int n)
{
    /* Write your code here */
    return 0;
}`,
        solution: c`#include <stdio.h>

int isPrime(int n);

int main()
{
    int n;
    scanf("%d", &n);
    printf("%s\n", isPrime(n) ? "prime" : "not prime");
    return 0;
}

int isPrime(int n)
{
    int d;
    if (n < 2)
        return 0;
    for (d = 2; d * d <= n; d++)
        if (n % d == 0)
            return 0;
    return 1;
}`,
        tests: [["7", "prime"], ["1", "not prime"], ["2", "prime"], ["9", "not prime"], ["97", "prime"], ["91", "not prime"]],
        hints: ["Numbers below 2 are not prime.", "Return 0 as soon as you find a divisor. Return 1 only after the loop has finished."],
      },
    },
    {
      title: "Macros",
      body: [
        "`#define SQUARE(x) x * x` is a macro with an argument. The preprocessor pastes the argument's text in place, without evaluating it.",
        "That makes `SQUARE(2 + 3)` become `2 + 3 * 2 + 3`, which is 11. Put parentheses around each argument and around the whole body: `#define SQUARE(x) ((x) * (x))`.",
        "Even then, `SQUARE(i++)` pastes i++ twice. A function has no such problem because its argument is evaluated once.",
      ],
      example: {
        code: c`#include <stdio.h>
#define BAD(x)  x * x
#define GOOD(x) ((x) * (x))

int main()
{
    printf("%d %d\n", BAD(2 + 3), GOOD(2 + 3));
    printf("%d %d\n", 100 / BAD(5), 100 / GOOD(5));
    return 0;
}`,
        tryThis: "Expand each macro on paper, then compare with the output.",
      },
      task: {
        prompt: ["Define a macro `MAX(a, b)` that gives the larger of two values and works inside larger expressions."],
        starter: c`#include <stdio.h>
/* Define MAX here */

int main()
{
    int x, y;
    scanf("%d %d", &x, &y);
    printf("%d\n", 10 * MAX(x, y + 1));
    return 0;
}`,
        solution: c`#include <stdio.h>
#define MAX(a, b) ((a) > (b) ? (a) : (b))

int main()
{
    int x, y;
    scanf("%d %d", &x, &y);
    printf("%d\n", 10 * MAX(x, y + 1));
    return 0;
}`,
        tests: [["3 8", "90"], ["8 3", "80"], ["5 5", "60"]],
        hints: ["Use the conditional operator.", "Without outer parentheses, 10 * would apply only to the first part."],
        rules: [{ re: /#define\s+MAX\s*\(/, msg: "Define MAX as a macro with #define." }],
      },
    },
  ],
  questions: [
    { kind: "output", code: c`int i, count = 0;
for (i = 10; i > 0; i -= 3)
    count++;
printf("%d %d", count, i);`, answer: "4 -2", why: "i takes 10, 7, 4 and 1 (4 passes). It then becomes -2, which fails the test." },
    { kind: "output", code: c`int x = 2;
switch (x) {
    case 1: printf("A");
    case 2: printf("B");
    case 3: printf("C"); break;
    default: printf("D");
}`, answer: "BC", why: "Execution starts at case 2 and falls through into case 3, where break ends the switch." },
    { kind: "output", code: c`int n = 0;
do {
    printf("%d ", n);
    n++;
} while (n > 5);
printf("%d", n);`, answer: "0 1", why: "A do-while body always runs once. n is then 1, and 1 > 5 is false." },
    { kind: "output", code: c`void change(int x) { x = 99; }
int main() {
    int x = 5;
    change(x);
    printf("%d", x);
    return 0;
}`, answer: "5", why: "Arguments are passed by value, so change() alters only its own copy." },
    { kind: "output", code: c`int i, j, n = 0;
for (i = 0; i < 3; i++)
    for (j = i; j < 3; j++)
        n++;
printf("%d", n);`, answer: "6", why: "The inner loop runs 3, 2 and then 1 times." },
    { kind: "output", code: c`int x = 10;
int main() {
    int x = 1;
    {
        int x = 2;
        printf("%d ", x);
    }
    printf("%d", x);
    return 0;
}`, answer: "2 1", why: "The innermost declaration in scope is used. The global x = 10 is hidden throughout main()." },
    { kind: "output", code: c`#define DOUBLE(x) x + x
int main() {
    printf("%d", 3 * DOUBLE(4));
    return 0;
}`, answer: "16", why: "It expands to 3 * 4 + 4 = 16. The macro needs outer parentheses to give 24." },
    { kind: "output", code: c`int i;
for (i = 1; i <= 6; i++) {
    if (i == 3) continue;
    if (i == 5) break;
    printf("%d", i);
}`, answer: "124", why: "3 is skipped by continue, and the loop ends when i reaches 5." },
    { kind: "mcq", prompt: "What does this print?", code: c`int x = 0;
if (x = 5)
    printf("yes %d", x);
else
    printf("no %d", x);`, options: ["`yes 5`", "`no 0`", "`yes 0`", "`no 5`"], answer: 0, verify: "output", why: "= assigns 5 to x. The value of the assignment is 5, which is non-zero and so true." },
    { kind: "mcq", prompt: "Which condition is true exactly when x is from 1 to 9 inclusive?", options: ["`x >= 1 && x <= 9`", "`1 <= x <= 9`", "`x >= 1 || x <= 9`", "`!(x < 1 && x > 9)`"], answer: 0, why: "1 <= x <= 9 compares 0 or 1 with 9, so it is always true. The || version is true for every x, and so is !(x < 1 && x > 9), because no x is both below 1 and above 9." },
    { kind: "mcq", prompt: "Why put a function prototype before main()?", options: ["So the compiler can check calls that appear before the definition", "To make the function run before main()", "To make its variables global", "To make it faster"], answer: 0, why: "The prototype tells the compiler the return type and parameter types before it reaches the definition." },
    { kind: "mcq", prompt: "In `if (n != 0 && 100 / n > 5)`, what happens when n is 0?", options: ["The division is never evaluated and the condition is false", "The program crashes with a division by zero", "The condition is true", "The result is undefined"], answer: 0, why: "&& stops at the first false operand, so the right-hand side is not evaluated." },
  ],
  cards: [
    { front: "while versus do-while", back: "while tests before the body, which may run zero times. do-while tests after it, so the body runs at least once." },
    { front: "What happens if a case has no break?", back: "Execution falls through into the next case's statements." },
    { front: "break versus continue", back: "break leaves the nearest loop (or switch). continue jumps to the loop's next iteration." },
    { front: "Call by value", back: "The function receives a copy of the argument. Changes to the parameter do not affect the caller's variable." },
    { front: "What is a function prototype?", back: "A declaration such as int max(int a, int b); that lets a function be called before it is defined." },
    { front: "Local versus global variable", back: "A local variable exists only inside its function or block. A global is declared outside all functions and is visible from there to the end of the file." },
    { front: "What counts as true in C?", back: "Any non-zero value. 0 is false. Comparisons produce 1 or 0." },
    { front: "How do you write a safe squaring macro?", back: "Put parentheses around each argument and around the whole body.", code: "#define SQUARE(x) ((x) * (x))" },
    { front: "Short-circuit evaluation", back: "&& stops at the first false operand and || at the first true one. The rest is not evaluated." },
  ],
  problems: [
    {
      slug: "gcd",
      title: "Greatest common divisor",
      difficulty: "easy",
      statement: ["Write `gcd()`, which returns the greatest common divisor of two positive integers.", "Euclid's method: while b is not 0, replace (a, b) by (b, a % b). When b reaches 0, a is the answer.", "For input `12 18` the program prints `6`."],
      starter: c`#include <stdio.h>

int gcd(int a, int b);

int main()
{
    int a, b;
    scanf("%d %d", &a, &b);
    printf("%d\n", gcd(a, b));
    return 0;
}

int gcd(int a, int b)
{
    /* Write your code here */
    return 0;
}`,
      solution: c`#include <stdio.h>

int gcd(int a, int b);

int main()
{
    int a, b;
    scanf("%d %d", &a, &b);
    printf("%d\n", gcd(a, b));
    return 0;
}

int gcd(int a, int b)
{
    while (b != 0) {
        int r = a % b;
        a = b;
        b = r;
    }
    return a;
}`,
      tests: [["12 18", "6"], ["17 5", "1"], ["100 25", "25"], ["8 8", "8"], ["1071 462", "21"]],
      hints: ["Save a % b in a temporary variable before you overwrite a."],
    },
    {
      slug: "number-pyramid",
      title: "Number pyramid",
      difficulty: "medium",
      statement: ["Read n (1 to 9) and print a centred pyramid. Row r has n − r leading spaces, then the digits 1 up to r, then back down to 1. Do not print spaces after the last digit.", "For input `3`:", "```\n  1\n 121\n12321\n```"],
      starter: c`#include <stdio.h>

int main()
{
    int n;
    scanf("%d", &n);
    /* Write your code here */

    return 0;
}`,
      solution: c`#include <stdio.h>

int main()
{
    int n, r, k;
    scanf("%d", &n);
    for (r = 1; r <= n; r++) {
        for (k = 0; k < n - r; k++)
            printf(" ");
        for (k = 1; k <= r; k++)
            printf("%d", k);
        for (k = r - 1; k >= 1; k--)
            printf("%d", k);
        printf("\n");
    }
    return 0;
}`,
      tests: [["3", "  1\n 121\n12321"], ["1", "1"], ["4", "   1\n  121\n 12321\n1234321"]],
      hints: ["Use three inner loops: spaces, counting up, counting down.", "The downward loop starts at r - 1 so the peak is not printed twice."],
    },
  ],
};
