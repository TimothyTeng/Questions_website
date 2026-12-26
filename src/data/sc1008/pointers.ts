import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

export const pointers: TopicContent = {
  know: [
    "Declare, initialise and dereference pointers, and read & and * correctly",
    "Trace programs in which two pointers refer to the same variable",
    "Write functions that change the caller's variables (pass by reference)",
    "Return more than one result through pointer parameters",
    "Recognise NULL, uninitialised pointers and type mismatches",
  ],
  steps: [
    {
      title: "Addresses and pointers",
      body: [
        "Every variable lives at an address in memory. `&x` gives the address of x. A **pointer** is a variable that stores an address.",
        "- `int *p;` declares p as a pointer to an int.",
        "- `p = &x;` makes p point to x.",
        "- `*p` is the variable p points to. You can read it or assign to it.",
        "The * has two jobs. In a declaration it says \"this is a pointer\". In an expression it means \"go to that address\".",
        "After `p = &x;`, *p and x are two names for the same memory, so changing one changes the other.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int x = 10;
    int *p = &x;

    printf("x = %d, *p = %d\n", x, *p);
    *p = 25;                      /* changes x */
    printf("x = %d, *p = %d\n", x, *p);
    printf("same address? %d\n", p == &x);
    return 0;
}`,
        tryThis: "Add printf(\"%p\\n\", (void *)p); to print the address itself.",
      },
      task: {
        prompt: ["Read an integer into `n`. Using only the pointer `p` (do not write n again after setting p), add 1 to the number and then double it. For `4` print `10`."],
        starter: c`#include <stdio.h>

int main()
{
    int n;
    int *p;
    scanf("%d", &n);
    /* Point p at n, then change n through p */

    printf("%d\n", n);
    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    int n;
    int *p;
    scanf("%d", &n);
    p = &n;
    *p += 1;
    *p *= 2;
    printf("%d\n", n);
    return 0;
}`,
        tests: [["4", "10"], ["0", "2"], ["-3", "-4"]],
        hints: ["First p = &n;", "*p behaves like an ordinary int variable: *p = *p + 1;"],
        rules: [
          { re: /p\s*=\s*&n/, msg: "Make p point to n with p = &n;" },
          { re: /\bn\s*(=|\+=|\*=|\+\+)|\+\+\s*n\b/, not: true, msg: "Change the value through *p, not n." },
        ],
      },
    },
    {
      title: "Pointer assignment",
      body: [
        "Two assignments look alike but do different things:",
        "- `p = q;` copies the address. Both pointers now refer to the same variable.",
        "- `*p = *q;` copies the value. The pointers still refer to different variables.",
        "To trace these, draw a box for each variable and an arrow for each pointer. `p = ...` moves an arrow, and `*p = ...` writes in a box.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int a = 1, b = 2;
    int *p = &a, *q = &b;

    *p = *q;            /* a gets b's value */
    printf("%d %d\n", a, b);
    p = q;              /* p now points to b */
    *p = 50;
    printf("%d %d\n", a, b);
    return 0;
}`,
        tryThis: "Swap the order of the two assignments and predict the result.",
      },
      task: {
        prompt: ["`p` must end up pointing to the larger of a and b. The program then sets that variable to 0 through p. If they are equal, point to a. Do not change the last two statements."],
        starter: c`#include <stdio.h>

int main()
{
    int a, b;
    int *p = NULL;
    scanf("%d %d", &a, &b);
    /* Write your code here */

    *p = 0;
    printf("%d %d\n", a, b);
    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    int a, b;
    int *p = NULL;
    scanf("%d %d", &a, &b);
    if (a >= b)
        p = &a;
    else
        p = &b;
    *p = 0;
    printf("%d %d\n", a, b);
    return 0;
}`,
        tests: [["3 8", "3 0"], ["9 2", "0 2"], ["5 5", "0 5"]],
        hints: ["Assign an address to p: p = &a; or p = &b;"],
      },
    },
    {
      title: "Pass by reference",
      body: [
        "A function receives copies of its arguments, so it cannot change the caller's variables directly. If you pass an **address** instead, the function can follow it and change the original.",
        "Three places need to match:",
        "- The prototype takes a pointer: `void swap(int *a, int *b);`",
        "- The call passes addresses: `swap(&x, &y);`",
        "- The body dereferences: `*a = *b;`",
        "This is also why scanf() needs &: it has to store a value in your variable.",
      ],
      example: {
        code: c`#include <stdio.h>

void byValue(int n)      { n = 100; }
void byReference(int *n) { *n = 100; }

int main()
{
    int x = 1, y = 1;

    byValue(x);
    byReference(&y);
    printf("x = %d, y = %d\n", x, y);
    return 0;
}`,
        tryThis: "Call byReference(y) without the &. What does the compiler say?",
      },
      task: {
        prompt: ["Write `swap()` so that it exchanges the caller's two variables."],
        starter: c`#include <stdio.h>

void swap(int *a, int *b);

int main()
{
    int x, y;
    scanf("%d %d", &x, &y);
    swap(&x, &y);
    printf("%d %d\n", x, y);
    return 0;
}

void swap(int *a, int *b)
{
    /* Write your code here */
}`,
        solution: c`#include <stdio.h>

void swap(int *a, int *b);

int main()
{
    int x, y;
    scanf("%d %d", &x, &y);
    swap(&x, &y);
    printf("%d %d\n", x, y);
    return 0;
}

void swap(int *a, int *b)
{
    int temp = *a;
    *a = *b;
    *b = temp;
}`,
        tests: [["3 7", "7 3"], ["-1 0", "0 -1"], ["4 4", "4 4"]],
        hints: ["You need a temporary int (not a pointer).", "Swapping a and b themselves only swaps the local copies of the addresses."],
      },
    },
    {
      title: "Returning results through pointers",
      body: [
        "`return` gives back one value. To give back several, take a pointer parameter for each result and store the answers through them.",
        "SC1008 questions often ask for both versions of a function: one that returns the answer, and one that is `void` and passes it back through a pointer parameter such as `int *result`.",
        "Inside the function, compute with an ordinary local variable and store the answer at the end. It is easier to read than *result everywhere, and avoids the mistake of using *result before it has a value.",
      ],
      example: {
        code: c`#include <stdio.h>

int square1(int n)
{
    return n * n;
}

void square2(int n, int *result)
{
    *result = n * n;
}

int main()
{
    int r;
    printf("%d\n", square1(6));
    square2(6, &r);
    printf("%d\n", r);
    return 0;
}`,
      },
      task: {
        prompt: ["Write `minMax()`, which stores the smallest and largest of three numbers in the caller's variables."],
        starter: c`#include <stdio.h>

void minMax(int a, int b, int c, int *min, int *max);

int main()
{
    int a, b, c, lo = 0, hi = 0;
    scanf("%d %d %d", &a, &b, &c);
    minMax(a, b, c, &lo, &hi);
    printf("min = %d, max = %d\n", lo, hi);
    return 0;
}

void minMax(int a, int b, int c, int *min, int *max)
{
    /* Write your code here */
}`,
        solution: c`#include <stdio.h>

void minMax(int a, int b, int c, int *min, int *max);

int main()
{
    int a, b, c, lo = 0, hi = 0;
    scanf("%d %d %d", &a, &b, &c);
    minMax(a, b, c, &lo, &hi);
    printf("min = %d, max = %d\n", lo, hi);
    return 0;
}

void minMax(int a, int b, int c, int *min, int *max)
{
    *min = a;
    *max = a;
    if (b < *min) *min = b;
    if (c < *min) *min = c;
    if (b > *max) *max = b;
    if (c > *max) *max = c;
}`,
        tests: [["3 9 5", "min = 3, max = 9"], ["7 7 7", "min = 7, max = 7"], ["5 -2 1", "min = -2, max = 5"], ["1 2 3", "min = 1, max = 3"]],
        hints: ["Start with *min = a and *max = a.", "Then compare b and c with each."],
      },
    },
    {
      title: "NULL and bad pointers",
      body: [
        "A pointer that has not been set holds a garbage address. Writing through it corrupts memory or crashes.",
        "`NULL` is a special value meaning \"points to nothing\". Initialise a pointer to NULL if it has no target yet, and check before dereferencing: `if (p != NULL)`.",
        "Match the types: an `int *` should hold the address of an int, not of a double.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int *p = NULL;

    if (p == NULL)
        printf("p points to nothing\n");
    *p = 5;                       /* crash */
    printf("never printed\n");
    return 0;
}`,
        tryThis: "Declare an int and point p at it so that the program finishes.",
      },
    },
  ],
  questions: [
    { kind: "output", code: c`int a = 5, b = 8;
int *p = &a, *q = &b;
*p = *q + 1;
p = q;
*p = 0;
printf("%d %d", a, b);`, answer: "9 0", why: "*p = *q + 1 makes a 9. p = q moves p to b, so *p = 0 clears b." },
    { kind: "output", code: c`void f(int *x, int y) {
    *x = *x + y;
    y = 0;
}
int main() {
    int a = 3, b = 4;
    f(&a, b);
    printf("%d %d", a, b);
    return 0;
}`, answer: "7 4", why: "a is passed by reference and changes to 7. b is passed by value, so setting y to 0 has no effect on it." },
    { kind: "output", code: c`int n = 10;
int *p = &n;
(*p)++;
n = *p * 2;
printf("%d", *p);`, answer: "22", why: "(*p)++ makes n 11, then n = 22. *p is n." },
    { kind: "output", code: c`void swap(int *a, int *b) {
    int *t = a;
    a = b;
    b = t;
}
int main() {
    int x = 1, y = 2;
    swap(&x, &y);
    printf("%d %d", x, y);
    return 0;
}`, answer: "1 2", why: "Only the local pointer copies are exchanged. The values they point to are never touched, so nothing changes in main()." },
    { kind: "output", code: c`int x = 4;
int *p = &x;
int **pp = &p;
**pp = 9;
printf("%d %d", x, *p);`, answer: "9 9", why: "pp points to p, and p points to x, so **pp is x." },
    { kind: "output", code: c`int a = 2, b = 3;
int *p = &a;
b = *p * b;
*p = b - *p;
printf("%d %d", a, b);`, answer: "4 6", why: "b = 2 * 3 = 6, then a = 6 - 2 = 4. The * is a dereference before p and a multiplication between values." },
    { kind: "mcq", prompt: "After `int x = 5; int *p = &x;`, which expression is x's address?", options: ["`p`", "`*p`", "`&p`", "`*x`"], answer: 0, why: "p stores &x. *p is the value 5, &p is the address of the pointer itself, and *x is an error." },
    { kind: "mcq", prompt: "`void reset(int *n);` is declared, and `total` is an int. Which call is correct?", options: ["`reset(&total);`", "`reset(total);`", "`reset(*total);`", "`reset(int *total);`"], answer: 0, why: "The parameter is a pointer, so pass an address." },
    { kind: "mcq", prompt: "In `int *p, q;`, what is the type of q?", options: ["int", "pointer to int", "pointer to pointer to int", "It does not compile"], answer: 0, why: "The * belongs to p only. To declare two pointers, write int *p, *q;" },
    { kind: "mcq", prompt: "What is wrong with `int *p; *p = 7;`?", options: ["p has not been set, so 7 is written to an unknown address", "7 is not an address", "*p cannot be assigned to", "Nothing is wrong"], answer: 0, why: "p must point at a real int first. As written, the behaviour is undefined." },
    { kind: "mcq", prompt: "Why does `scanf(\"%d\", &n)` need the &?", options: ["scanf must know where to store the value, so it needs n's address", "It makes n global", "It converts n to an integer", "It checks that n is not NULL"], answer: 0, why: "Arguments are passed by value, so scanf could not change n without its address." },
  ],
  cards: [
    { front: "&x and *p", back: "&x is the address of x. *p is the variable that p points to." },
    { front: "p = q; versus *p = *q;", back: "The first makes p point to the same variable as q. The second copies the value q points to into the variable p points to." },
    { front: "Three parts of pass by reference in C", back: "A pointer parameter (int *n), an address in the call (f(&x)), and dereferencing in the body (*n = ...)." },
    { front: "What is NULL?", back: "A pointer value meaning \"points to nothing\". Dereferencing it crashes the program." },
    { front: "How can a function return two results?", back: "Take two pointer parameters and store a result through each." },
    { front: "What does int *p, q; declare?", back: "p is a pointer to int, but q is a plain int." },
    { front: "*p++ versus (*p)++", back: "*p++ gives the value at p and then moves the pointer. (*p)++ increments the value p points to." },
    { front: "What is an int **pp?", back: "A pointer to a pointer to int. *pp is an int * and **pp is an int." },
    { front: "Write swap() for two ints", back: "Dereference to exchange the values, using a temporary int.", code: "void swap(int *a, int *b)\n{\n    int t = *a;\n    *a = *b;\n    *b = t;\n}" },
  ],
  problems: [
    {
      slug: "digit-pos",
      title: "digitPos",
      difficulty: "medium",
      official: "Sample C question 1",
      statement: [
        "Write `digitPos1()`, which returns the position of the first appearance of a digit in a positive number. Positions count from the right and start at 1. Return 0 if the digit does not appear.",
        "Then write `digitPos2()`, which does the same but passes the answer back through the pointer parameter `result`.",
        "- digitPos1(12315, 1) returns 2",
        "- digitPos1(12, 3) returns 0",
      ],
      starter: c`#include <stdio.h>

int digitPos1(int num, int digit);
void digitPos2(int num, int digit, int *result);

int main()
{
    int number, digit, result = 0;

    printf("Enter the number: \n");
    scanf("%d", &number);
    printf("Enter the digit: \n");
    scanf("%d", &digit);
    printf("digitPos1(): %d\n", digitPos1(number, digit));
    digitPos2(number, digit, &result);
    printf("digitPos2(): %d\n", result);
    return 0;
}

int digitPos1(int num, int digit)
{
    /* Write your code here */
    return -1;
}

void digitPos2(int num, int digit, int *result)
{
    /* Write your code here */
}`,
      solution: c`#include <stdio.h>

int digitPos1(int num, int digit);
void digitPos2(int num, int digit, int *result);

int main()
{
    int number, digit, result = 0;

    printf("Enter the number: \n");
    scanf("%d", &number);
    printf("Enter the digit: \n");
    scanf("%d", &digit);
    printf("digitPos1(): %d\n", digitPos1(number, digit));
    digitPos2(number, digit, &result);
    printf("digitPos2(): %d\n", result);
    return 0;
}

int digitPos1(int num, int digit)
{
    int pos = 1;
    while (num > 0) {
        if (num % 10 == digit)
            return pos;
        num /= 10;
        pos++;
    }
    return 0;
}

void digitPos2(int num, int digit, int *result)
{
    int pos = 1;
    *result = 0;
    while (num > 0 && *result == 0) {
        if (num % 10 == digit)
            *result = pos;
        num /= 10;
        pos++;
    }
}`,
      tests: [
        ["234567\n6", "Enter the number:\nEnter the digit:\ndigitPos1(): 2\ndigitPos2(): 2"],
        ["234567\n8", "Enter the number:\nEnter the digit:\ndigitPos1(): 0\ndigitPos2(): 0"],
        ["12315\n1", "Enter the number:\nEnter the digit:\ndigitPos1(): 2\ndigitPos2(): 2"],
        ["7000\n7", "Enter the number:\nEnter the digit:\ndigitPos1(): 4\ndigitPos2(): 4"],
        ["7000\n0", "Enter the number:\nEnter the digit:\ndigitPos1(): 1\ndigitPos2(): 1"],
      ],
      hints: ["num % 10 is the digit at position 1. Drop it with num /= 10 and move to the next position.", "Return as soon as you find a match. In digitPos2, stop at the first match and make sure *result is 0 when there is none."],
    },
    {
      slug: "split-time",
      title: "Split a time",
      difficulty: "easy",
      statement: ["Write `splitTime()`, which takes a number of minutes and passes back the hours and remaining minutes through pointers.", "For input `135` the program prints `2 h 15 min`."],
      starter: c`#include <stdio.h>

/* Write splitTime() here */

int main()
{
    int total, hours, minutes;
    scanf("%d", &total);
    splitTime(total, &hours, &minutes);
    printf("%d h %d min\n", hours, minutes);
    return 0;
}`,
      solution: c`#include <stdio.h>

void splitTime(int total, int *hours, int *minutes)
{
    *hours = total / 60;
    *minutes = total % 60;
}

int main()
{
    int total, hours, minutes;
    scanf("%d", &total);
    splitTime(total, &hours, &minutes);
    printf("%d h %d min\n", hours, minutes);
    return 0;
}`,
      tests: [["135", "2 h 15 min"], ["59", "0 h 59 min"], ["60", "1 h 0 min"], ["1440", "24 h 0 min"]],
      hints: ["Work out the parameter types from the call: an int and two addresses of ints."],
    },
  ],
};
