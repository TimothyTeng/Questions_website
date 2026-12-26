import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

export const cBasics: TopicContent = {
  know: [
    "Write a complete C program: #include, main(), declarations, statements, return 0",
    "Choose between int, float, double and char, and declare constants",
    "Predict integer division, %, casts and mixed-type arithmetic",
    "Trace ++ / -- in prefix and postfix form, and compound assignments",
    "Use printf() and scanf() with the right conversion specifiers and &",
  ],
  steps: [
    {
      title: "Your first C program",
      body: [
        "A C program is a set of functions, and execution starts at `main()`. Unlike Python, C is compiled: the whole file is translated to machine code before anything runs, so a single syntax error means nothing runs.",
        "- `#include <stdio.h>` makes the input/output functions available. Lines starting with # are handled by the preprocessor, before compilation.",
        "- Every statement ends with a semicolon, and braces `{ }` (not indentation) group statements.",
        "- `return 0;` tells the operating system that the program finished normally.",
        "- `/* ... */` is a comment.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    /* \n moves to a new line */
    printf("Hello, SC1008!\n");
    return 0;
}`,
        tryThis: "Delete the semicolon after printf(...) and run it. Read the compiler's message: it gives the line and column of the problem.",
      },
      task: {
        prompt: ["Print these two lines exactly:", "```\nC is compiled.\nPython is interpreted.\n```"],
        starter: c`#include <stdio.h>

int main()
{
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    printf("C is compiled.\n");
    printf("Python is interpreted.\n");
    return 0;
}`,
        tests: [["", "C is compiled.\nPython is interpreted."]],
        hints: ["Use one printf() per line.", "printf() does not add a new line for you: end each string with \\n."],
      },
    },
    {
      title: "Variables and data types",
      body: [
        "In C you declare a variable's type before using it, and the type never changes. An uninitialised local variable holds garbage, so give it a value before reading it.",
        "- `int` holds whole numbers, `float` and `double` hold real numbers (`double` is more precise), and `char` holds one character in single quotes such as 'A'.",
        "- A `char` is stored as a small integer, its ASCII code. 'A' is 65, so 'A' + 1 is 66, which is 'B'.",
        "- For constants, use `const double PI = 3.14159;` or the preprocessor form `#define PI 3.14159` (no = and no semicolon).",
        "printf() prints values by replacing each conversion specifier in turn: `%d` for int, `%f` for float and double, `%c` for char. `%.2f` means two decimal places.",
      ],
      example: {
        code: c`#include <stdio.h>
#define PI 3.14159

int main()
{
    int count = 3;
    double radius = 2.0;
    char grade = 'A';

    printf("count = %d\n", count);
    printf("area = %.2f\n", PI * radius * radius);
    printf("grade = %c, code = %d\n", grade, grade);
    printf("next = %c\n", grade + 1);
    return 0;
}`,
        tryThis: "Print count with %f. The compiler warns you, and the output is meaningless: printf() trusts the specifier, not the variable.",
      },
      task: {
        prompt: ["A shop sells 4 pens at $1.25 each. Using an `int` for the quantity and a `double` for the price, print:", "```\n4 pens cost $5.00\n```"],
        starter: c`#include <stdio.h>

int main()
{
    int quantity = 4;
    double price = 1.25;
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    int quantity = 4;
    double price = 1.25;
    printf("%d pens cost $%.2f\n", quantity, quantity * price);
    return 0;
}`,
        tests: [["", "4 pens cost $5.00"]],
        hints: ["You need two specifiers in one string: %d for the quantity and %.2f for the cost.", "An expression can be an argument: printf(\"...\", quantity, quantity * price);"],
        rules: [{ re: /quantity\s*\*\s*price|price\s*\*\s*quantity/, msg: "Compute the cost from quantity and price instead of typing 5.00." }],
      },
    },
    {
      title: "Reading input with scanf()",
      body: [
        "`scanf()` reads values typed by the user and stores them in variables. It needs to know where to store them, so pass each variable's address using `&`.",
        "- `scanf(\"%d\", &n)` reads an int, `%f` reads a float, and `%lf` reads a double. (printf uses %f for both.)",
        "- `scanf(\"%d %d\", &a, &b)` reads two integers separated by any spaces or new lines.",
        "- `%c` does not skip white space. Put a space before it, `\" %c\"`, to skip the new line left over from earlier input.",
        "Forgetting & is the classic mistake. The compiler warns you, and the program usually crashes.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int n;
    double x;
    char op;

    scanf("%d", &n);
    scanf("%lf", &x);
    scanf(" %c", &op);
    printf("n = %d, x = %.1f, op = %c\n", n, x, op);
    return 0;
}`,
        stdin: "7\n2.5\n+",
        tryThis: "Remove the space in \" %c\" and run again. op becomes the new line character that follows 2.5.",
      },
      task: {
        prompt: ["Read two integers and print their sum in the form `a + b = c`.", "For input `3 4` print `3 + 4 = 7`."],
        starter: c`#include <stdio.h>

int main()
{
    int a, b;
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    int a, b;
    scanf("%d %d", &a, &b);
    printf("%d + %d = %d\n", a, b, a + b);
    return 0;
}`,
        tests: [["3 4", "3 + 4 = 7"], ["-5 12", "-5 + 12 = 7"], ["100\n250", "100 + 250 = 350"]],
        hints: ["Read both with one call: scanf(\"%d %d\", &a, &b);", "The printf string needs three %d."],
      },
    },
    {
      title: "Arithmetic, division and casts",
      body: [
        "The operators are + - * / and %. The result's type depends on the operands' types.",
        "- int / int is an int, with the fraction dropped: 7 / 2 is 3, not 3.5.",
        "- If either operand is a double, the other is converted first: 7 / 2.0 is 3.5.",
        "- `%` gives the remainder and works on integers only: 17 % 5 is 2.",
        "- A cast converts one value: `(double)sum / n`. Cast before dividing. `(double)(sum / n)` is too late, because the fraction is already lost.",
        "- Assigning a double to an int drops the fraction: `int x = 3.9;` stores 3.",
        "Two idioms appear again and again: `n % 10` is the last digit of n, and `n / 10` removes it.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int sum = 7, n = 2;

    printf("%d\n", sum / n);
    printf("%.2f\n", (double)sum / n);
    printf("%.2f\n", (double)(sum / n));
    printf("%d %d\n", 2345 % 10, 2345 / 10);
    return 0;
}`,
        tryThis: "Before running it, write down the four lines you expect.",
      },
      task: {
        prompt: ["Read three integer marks and print their average with two decimal places, as in `Average: 71.67`."],
        starter: c`#include <stdio.h>

int main()
{
    int a, b, c;
    scanf("%d %d %d", &a, &b, &c);
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    int a, b, c;
    scanf("%d %d %d", &a, &b, &c);
    printf("Average: %.2f\n", (a + b + c) / 3.0);
    return 0;
}`,
        tests: [["70 70 75", "Average: 71.67"], ["1 2 2", "Average: 1.67"], ["50 60 70", "Average: 60.00"]],
        hints: ["(a + b + c) / 3 is an integer division.", "Divide by 3.0, or cast the sum to double."],
      },
    },
    {
      title: "Assignment, ++ and --",
      body: [
        "`x += 5` means `x = x + 5`, and likewise for -=, *=, /= and %=.",
        "`++` adds 1 and `--` subtracts 1. On a line of their own, x++ and ++x do the same thing. Inside a larger expression they differ:",
        "- `y = ++x` (prefix) changes x first, then uses the new value.",
        "- `y = x++` (postfix) uses the old value, then changes x.",
        "Changing a variable while computing an expression is called a **side effect**. Don't change the same variable twice in one expression, as in `i = i++ + ++i`: C leaves the result undefined.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int x = 5, y;

    y = x++;
    printf("x = %d, y = %d\n", x, y);
    y = ++x;
    printf("x = %d, y = %d\n", x, y);
    x *= y - 4;
    printf("x = %d\n", x);
    return 0;
}`,
        tryThis: "The last assignment is x = x * (y - 4), not x * y - 4. Check it against the output.",
      },
      task: {
        prompt: ["Read a number of seconds and print it as hours, minutes and seconds. For `3725` print `1h 2m 5s`."],
        starter: c`#include <stdio.h>

int main()
{
    int total;
    scanf("%d", &total);
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>

int main()
{
    int total;
    scanf("%d", &total);
    int h = total / 3600;
    total %= 3600;
    printf("%dh %dm %ds\n", h, total / 60, total % 60);
    return 0;
}`,
        tests: [["3725", "1h 2m 5s"], ["59", "0h 0m 59s"], ["7200", "2h 0m 0s"], ["86399", "23h 59m 59s"]],
        hints: ["An hour is 3600 seconds, so total / 3600 gives the hours.", "total %= 3600 keeps what is left after removing whole hours."],
      },
    },
  ],
  questions: [
    { kind: "output", code: c`int a = 17, b = 5;
printf("%d %d", a / b, a % b);`, answer: "3 2", why: "Both are ints: 17 / 5 drops the fraction to give 3, and the remainder is 2." },
    { kind: "output", code: c`int x = 5;
int y = x++ + 2;
printf("%d %d", x, y);`, answer: "6 7", why: "Postfix x++ gives the old value 5 to the expression, so y = 7. x then becomes 6." },
    { kind: "output", code: c`int x = 5;
int y = --x * 2;
printf("%d %d", x, y);`, answer: "4 8", why: "Prefix --x changes x to 4 first, then 4 * 2 = 8." },
    { kind: "output", code: c`int sum = 9, n = 4;
printf("%.2f %.2f", (double)sum / n, (double)(sum / n));`, answer: "2.25 2.00", why: "The first cast happens before the division. In the second, 9 / 4 is already 2 when it is converted." },
    { kind: "output", code: c`char ch = 'A';
printf("%c %d", ch + 2, ch);`, answer: "C 65", why: "A char is stored as its ASCII code. 65 + 2 = 67, which %c prints as C." },
    { kind: "output", code: c`int a = 2, b = 3, d = 4;
a += b * d - 1;
printf("%d", a);`, answer: "13", why: "a = a + (b * d - 1) = 2 + 11 = 13." },
    { kind: "mcq", prompt: "Which call correctly reads a double into `x`?", options: ["`scanf(\"%lf\", &x);`", "`scanf(\"%f\", &x);`", "`scanf(\"%lf\", x);`", "`scanf(\"%d\", &x);`"], answer: 0, why: "scanf needs %lf for a double and %f for a float, and it needs the variable's address (&x)." },
    { kind: "mcq", prompt: "What does this print?", code: c`printf("%d", 1 / 2 * 10);`, options: ["`0`", "`5`", "`10`", "`5.0`"], answer: 0, verify: "output", why: "/ and * have equal precedence and group left to right: 1 / 2 is 0, and 0 * 10 is 0." },
    { kind: "mcq", prompt: "What happens with this program?", code: c`const int MAX = 10;
MAX = 20;
printf("%d", MAX);`, options: ["It does not compile", "It prints 20", "It prints 10", "It crashes when it runs"], answer: 0, verify: "error", why: "A const variable cannot be assigned after it is initialised, so the compiler rejects the program." },
    { kind: "mcq", prompt: "When are lines that start with # processed?", options: ["Before compilation, by the preprocessor", "While the program is running", "After linking", "Only when main() calls them"], answer: 0, why: "The preprocessor handles #include and #define first, then the compiler sees the resulting text." },
    { kind: "mcq", prompt: "`int x = 3.9;` stores which value in x?", options: ["3", "4", "3.9", "Nothing: it does not compile"], answer: 0, why: "Converting a real value to int drops the fraction. It does not round." },
  ],
  cards: [
    { front: "Where does a C program start running?", back: "At main(). return 0; from main() signals normal termination." },
    { front: "%d, %f, %c, %s in printf()", back: "int, float or double, char, string." },
    { front: "How do you read a double with scanf()?", back: "scanf(\"%lf\", &x). %f is for float, and you must pass the address." },
    { front: "7 / 2 and 7 / 2.0 in C", back: "3 and 3.5. Division is only a real division if at least one operand is a real number." },
    { front: "x++ versus ++x inside an expression", back: "x++ uses the old value and then increments. ++x increments first and uses the new value." },
    { front: "What is a side effect?", back: "A change made while evaluating an expression or calling a function, such as x++ changing x or a function changing a global variable." },
    { front: "How do you get the last digit of n, and remove it?", back: "n % 10 gives the last digit. n / 10 removes it." },
    { front: "#define PI 3.14159 versus const double PI = 3.14159;", back: "#define is text replacement by the preprocessor. const declares a typed variable that cannot be assigned again." },
    { front: "Why write \" %c\" with a leading space in scanf()?", back: "%c does not skip white space. The space skips the new line left by earlier input." },
  ],
  problems: [
    {
      slug: "temperature",
      title: "Temperature converter",
      difficulty: "easy",
      statement: ["Read a temperature in Fahrenheit (a real number) and print it in Celsius with one decimal place, followed by a space and C.", "The formula is C = 5/9 × (F − 32).", "For input `212` print `100.0 C`."],
      starter: c`#include <stdio.h>

int main()
{
    double f;
    /* Write your code here */

    return 0;
}`,
      solution: c`#include <stdio.h>

int main()
{
    double f;
    scanf("%lf", &f);
    printf("%.1f C\n", 5.0 / 9.0 * (f - 32));
    return 0;
}`,
      tests: [["212", "100.0 C"], ["32", "0.0 C"], ["98.6", "37.0 C"], ["-40", "-40.0 C"]],
      hints: ["If every answer is 0.0, look at 5/9: both are integers."],
    },
    {
      slug: "reverse-three",
      title: "Reverse a three-digit number",
      difficulty: "easy",
      statement: ["Read a three-digit positive integer and print its digits in reverse, each separated by a space. Use only arithmetic: no loops or arrays are needed.", "For input `472` print `2 7 4`."],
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
    int n;
    scanf("%d", &n);
    printf("%d %d %d\n", n % 10, n / 10 % 10, n / 100);
    return 0;
}`,
      tests: [["472", "2 7 4"], ["100", "0 0 1"], ["999", "9 9 9"], ["305", "5 0 3"]],
      hints: ["n % 10 is the last digit.", "The middle digit is n / 10 % 10."],
    },
  ],
};
