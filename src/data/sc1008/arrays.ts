import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

const main1 = (call: string) => c`int main()
{
    int ar[SIZE], n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &ar[i]);
    ${call}
    return 0;
}`;

export const arrays: TopicContent = {
  know: [
    "Declare, initialise and traverse 1-D arrays without going out of bounds",
    "Use the array name as a pointer: ar[i] is *(ar + i)",
    "Pass arrays (and their sizes) to functions that read or change them",
    "Find a maximum, search, count, reverse and sort",
    "Declare, traverse and pass 2-D arrays, including rows, columns and diagonals",
  ],
  steps: [
    {
      title: "One-dimensional arrays",
      body: [
        "An array is a row of elements of the same type, stored next to each other. `int ar[5];` has elements ar[0] to ar[4].",
        "- Initialise with `int ar[5] = {3, 1, 4};`. The elements you leave out become 0. Without any initialiser, a local array holds garbage.",
        "- The standard loop is `for (i = 0; i < n; i++)`. Using `<=` reads one element too many.",
        "C does not check array bounds. ar[5] here may crash, or quietly read or damage another variable. This site stops the program for you when it can tell.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int ar[5] = {3, 1, 4};
    int i;

    for (i = 0; i < 5; i++)
        printf("ar[%d] = %d\n", i, ar[i]);
    return 0;
}`,
        tryThis: "Change < to <= and run it. On a lab machine you might see a garbage value rather than a crash.",
      },
      task: {
        prompt: ["Read n (up to 20) and then n integers. Print them in reverse order, each followed by a space."],
        starter: c`#include <stdio.h>
#define SIZE 20

int main()
{
    int ar[SIZE], n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &ar[i]);
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>
#define SIZE 20

int main()
{
    int ar[SIZE], n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%d", &ar[i]);
    for (i = n - 1; i >= 0; i--)
        printf("%d ", ar[i]);
    return 0;
}`,
        tests: [["4\n1 2 3 4", "4 3 2 1"], ["1\n9", "9"], ["6\n5 5 6 6 7 0", "0 7 6 6 5 5"]],
        hints: ["The last element is ar[n - 1].", "Loop while i >= 0, with i--."],
      },
    },
    {
      title: "Arrays as function arguments",
      body: [
        "When you pass an array, C passes the address of its first element, not a copy. So a function **can** change the caller's array.",
        "The parameter may be written `int ar[]` or `int *ar`: they mean the same. The function cannot tell how long the array is, so pass the size as well: `int sum(int ar[], int n)`.",
        "Call it with just the name: `sum(ar, n)`, not `sum(ar[], n)`.",
        "Inside the function, `sizeof(ar)` is the size of a pointer, not of the array.",
      ],
      example: {
        code: c`#include <stdio.h>

void addOne(int ar[], int n)
{
    int i;
    for (i = 0; i < n; i++)
        ar[i]++;
}

int main()
{
    int data[3] = {10, 20, 30};

    addOne(data, 3);
    printf("%d %d %d\n", data[0], data[1], data[2]);
    return 0;
}`,
        tryThis: "Pass 2 instead of 3, then call addOne(&data[1], 2).",
      },
      task: {
        prompt: ["Write `findMax()`, which returns the **index** of the largest element. If the largest value appears more than once, return the first index."],
        starter: c`#include <stdio.h>
#define SIZE 20

int findMax(int ar[], int n)
{
    /* Write your code here */
    return -1;
}

${main1('printf("%d\\n", findMax(ar, n));')}`,
        solution: c`#include <stdio.h>
#define SIZE 20

int findMax(int ar[], int n)
{
    int i, best = 0;
    for (i = 1; i < n; i++)
        if (ar[i] > ar[best])
            best = i;
    return best;
}

${main1('printf("%d\\n", findMax(ar, n));')}`,
        tests: [["5\n3 9 2 9 1", "1"], ["1\n4", "0"], ["3\n-5 -2 -9", "1"], ["4\n1 2 3 4", "3"]],
        hints: ["Track the index of the best element so far, starting at 0.", "Starting a maximum at 0 instead of the first element fails when all the numbers are negative.", "Use > rather than >= to keep the first of equal values."],
      },
    },
    {
      title: "Pointers and arrays",
      body: [
        "The name of an array is the address of its first element: `ar` equals `&ar[0]`.",
        "Adding 1 to a pointer moves it by one **element**, not one byte. So `ar + i` is `&ar[i]`, and `*(ar + i)` is `ar[i]`.",
        "- `*(ar + 2)` is the element at index 2. `*ar + 2` is the first element plus 2.",
        "- You can move a pointer variable with `p++`, but an array name is a constant, so `ar++` is an error.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int ar[4] = {10, 20, 30, 40};
    int *p = ar;

    printf("%d %d\n", *(ar + 2), *ar + 2);
    p++;
    printf("%d %d\n", *p, p[1]);
    printf("%d\n", (int)(p - ar));
    return 0;
}`,
        tryThis: "Predict all five numbers first.",
      },
      task: {
        prompt: ["Write `sumArray()` using pointer notation only: no square brackets inside the function."],
        starter: c`#include <stdio.h>
#define SIZE 20

int sumArray(int *p, int n)
{
    /* Write your code here, without [ ] */
    return 0;
}

${main1('printf("%d\\n", sumArray(ar, n));')}`,
        solution: c`#include <stdio.h>
#define SIZE 20

int sumArray(int *p, int n)
{
    int i, sum = 0;
    for (i = 0; i < n; i++)
        sum += *(p + i);
    return sum;
}

${main1('printf("%d\\n", sumArray(ar, n));')}`,
        tests: [["3\n1 2 3", "6"], ["1\n-4", "-4"], ["5\n10 20 30 40 50", "150"]],
        hints: ["*(p + i) is element i.", "Or add *p and then do p++."],
        rules: [{ re: /sumArray\s*\(int[^{]*\{[^}]*\[/, not: true, msg: "Use pointer notation such as *(p + i) inside sumArray(), not [ ]." }],
      },
    },
    {
      title: "Changing an array in place",
      body: [
        "Many questions ask you to rearrange an array without a second one. The tool is a swap through a temporary variable.",
        "To reverse, swap the first with the last, the second with the second-last, and stop in the middle. Going all the way to the end swaps everything back.",
        "**Selection sort** uses the same swap: for each position, find the smallest remaining element and swap it into place.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int ar[5] = {29, 10, 14, 37, 13};
    int i, j, min, temp;

    for (i = 0; i < 4; i++) {
        min = i;
        for (j = i + 1; j < 5; j++)
            if (ar[j] < ar[min])
                min = j;
        temp = ar[i];
        ar[i] = ar[min];
        ar[min] = temp;
        for (j = 0; j < 5; j++)
            printf("%d ", ar[j]);
        printf("\n");
    }
    return 0;
}`,
        tryThis: "Each output line is one pass. Change one comparison to sort in descending order.",
      },
      task: {
        prompt: ["Write `reverse()`, which reverses the array in place."],
        starter: c`#include <stdio.h>
#define SIZE 20

void reverse(int ar[], int n)
{
    /* Write your code here */
}

${main1('reverse(ar, n);\n    for (i = 0; i < n; i++)\n        printf("%d ", ar[i]);')}`,
        solution: c`#include <stdio.h>
#define SIZE 20

void reverse(int ar[], int n)
{
    int i, temp;
    for (i = 0; i < n / 2; i++) {
        temp = ar[i];
        ar[i] = ar[n - 1 - i];
        ar[n - 1 - i] = temp;
    }
}

${main1('reverse(ar, n);\n    for (i = 0; i < n; i++)\n        printf("%d ", ar[i]);')}`,
        tests: [["5\n1 2 3 4 5", "5 4 3 2 1"], ["4\n1 2 3 4", "4 3 2 1"], ["1\n7", "7"]],
        hints: ["The partner of index i is n - 1 - i.", "Loop only while i < n / 2."],
      },
    },
    {
      title: "Two-dimensional arrays",
      body: [
        "`int m[3][4];` has 3 rows and 4 columns, and `m[r][c]` is one element. Rows are stored one after another in memory.",
        "Use nested loops. With the row in the outer loop you go across each row. With the column in the outer loop you go down each column.",
        "As a parameter, the first dimension may be empty but the second must be given: `void f(int m[][SIZE], int rows, int cols)`. The compiler needs the row length to work out where each row starts.",
        "In a square matrix, the main diagonal has r == c, elements below it have r > c, and elements above it have r < c.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    int m[3][3] = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
    int r, c, diag = 0;

    for (r = 0; r < 3; r++)
        diag += m[r][r];
    printf("diagonal = %d\n", diag);

    for (r = 0; r < 3; r++) {
        for (c = 0; c < 3; c++)
            printf("%d ", r > c ? 0 : m[r][c]);
        printf("\n");
    }
    return 0;
}`,
        tryThis: "Change the condition to show the lower triangle.",
      },
      task: {
        prompt: ["Write `colSums()`, which prints the sum of each column, each followed by a space."],
        starter: c`#include <stdio.h>
#define SIZE 10

void colSums(int m[][SIZE], int rows, int cols)
{
    /* Write your code here */
}

int main()
{
    int m[SIZE][SIZE], rows, cols, r, c;
    scanf("%d %d", &rows, &cols);
    for (r = 0; r < rows; r++)
        for (c = 0; c < cols; c++)
            scanf("%d", &m[r][c]);
    colSums(m, rows, cols);
    return 0;
}`,
        solution: c`#include <stdio.h>
#define SIZE 10

void colSums(int m[][SIZE], int rows, int cols)
{
    int r, c, sum;
    for (c = 0; c < cols; c++) {
        sum = 0;
        for (r = 0; r < rows; r++)
            sum += m[r][c];
        printf("%d ", sum);
    }
}

int main()
{
    int m[SIZE][SIZE], rows, cols, r, c;
    scanf("%d %d", &rows, &cols);
    for (r = 0; r < rows; r++)
        for (c = 0; c < cols; c++)
            scanf("%d", &m[r][c]);
    colSums(m, rows, cols);
    return 0;
}`,
        tests: [["2 3\n1 2 3\n4 5 6", "5 7 9"], ["1 1\n8", "8"], ["3 2\n1 1\n1 1\n1 1", "3 3"]],
        hints: ["Put the column in the outer loop.", "Reset sum to 0 at the start of each column."],
      },
    },
  ],
  questions: [
    { kind: "output", code: c`int ar[5] = {2, 4};
printf("%d %d", ar[1], ar[4]);`, answer: "4 0", why: "A partly initialised array has its remaining elements set to 0." },
    { kind: "output", code: c`int ar[] = {5, 10, 15, 20};
int *p = ar + 1;
printf("%d %d %d", *p, *(p + 2), *p + 2);`, answer: "10 20 12", why: "p points to ar[1]. *(p + 2) is ar[3], and *p + 2 is 10 + 2." },
    { kind: "output", code: c`void f(int a[], int n) {
    a[0] = 99;
    n = 0;
}
int main() {
    int a[2] = {1, 2}, n = 2;
    f(a, n);
    printf("%d %d", a[0], n);
    return 0;
}`, answer: "99 2", why: "The array is passed as an address, so its element changes. n is passed by value." },
    { kind: "output", code: c`int m[2][3] = {{1, 2, 3}, {4, 5, 6}};
int r, t = 0;
for (r = 0; r < 2; r++)
    t += m[r][2];
printf("%d", t);`, answer: "9", why: "It adds column 2: 3 + 6." },
    { kind: "output", code: c`int ar[4] = {1, 2, 3, 4}, i;
for (i = 1; i < 4; i++)
    ar[i] += ar[i - 1];
printf("%d %d", ar[2], ar[3]);`, answer: "6 10", why: "Each element becomes a running total: 1, 3, 6, 10." },
    { kind: "output", code: c`int a[3] = {7, 8, 9};
int *p = a;
printf("%d ", *p++);
printf("%d", *p);`, answer: "7 8", why: "*p++ gives the value at p (7), then moves p to the next element." },
    { kind: "output", code: c`int m[3][3] = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
int r, c, s = 0;
for (r = 0; r < 3; r++)
    for (c = 0; c < r; c++)
        s += m[r][c];
printf("%d", s);`, answer: "19", why: "c < r selects the elements below the diagonal: 4 + 7 + 8." },
    { kind: "mcq", prompt: "For `int ar[10];`, which indices are valid?", options: ["0 to 9", "1 to 10", "0 to 10", "1 to 9"], answer: 0, why: "Indices start at 0 and end at size - 1." },
    { kind: "mcq", prompt: "Which expression equals `ar[3]`?", options: ["`*(ar + 3)`", "`*ar + 3`", "`ar + 3`", "`&ar[3]`"], answer: 0, why: "ar + 3 is the address of element 3, and * reads the value there." },
    { kind: "mcq", prompt: "Which parameter declaration is valid for a 2-D array of 10 columns?", options: ["`int m[][10]`", "`int m[10][]`", "`int m[][]`", "`int m`"], answer: 0, why: "Every dimension except the first must be given, so the compiler can find where each row starts." },
    { kind: "mcq", prompt: "`int ar[5]; int *p = ar;` Which statement does not compile?", code: c`int ar[5] = {0};
int *p = ar;
p++;
ar++;`, options: ["`ar++;`", "`p++;`", "`int *p = ar;`", "All of them compile"], answer: 0, verify: "error", why: "An array name is a constant address, so it cannot be changed. p is a variable, so it can." },
    { kind: "mcq", prompt: "Why do array functions usually take a size parameter?", options: ["The function receives only the address of the first element, so it cannot tell the length", "Arrays are copied and the copy needs a size", "C requires every function to have an int parameter", "To convert the array to a pointer"], answer: 0, why: "Inside the function the parameter is just a pointer." },
  ],
  cards: [
    { front: "What does an array name mean in an expression?", back: "The address of its first element: ar is the same as &ar[0]." },
    { front: "ar[i] in pointer notation", back: "*(ar + i). Its address, &ar[i], is ar + i." },
    { front: "*(ar + 2) versus *ar + 2", back: "The first is the element at index 2. The second is the first element plus 2." },
    { front: "Why can a function change the caller's array?", back: "Passing an array passes the address of its first element, not a copy of the elements." },
    { front: "int ar[5] = {1, 2};", back: "The elements are 1, 2, 0, 0, 0. The rest are set to zero." },
    { front: "How is a 2-D array parameter declared?", back: "Give the number of columns: void f(int m[][COLS], int rows)." },
    { front: "Diagonal, below and above in a square matrix m[r][c]", back: "Diagonal: r == c. Below: r > c. Above: r < c." },
    { front: "How do you reverse an array in place?", back: "Swap ar[i] with ar[n - 1 - i] for i from 0 while i < n / 2." },
    { front: "What does p++ do when p points into an int array?", back: "It moves p to the next element, which is sizeof(int) bytes further on." },
  ],
  problems: [
    {
      slug: "reduce-matrix",
      title: "reduceMatrix2D",
      difficulty: "medium",
      official: "Sample C question 2",
      statement: [
        "Reduce a square matrix to upper-triangular form. Each diagonal element becomes the sum of the original elements on and below it in its column, and every element below the diagonal becomes 0. Elements above the diagonal stay the same.",
        "For example, column 0 of the first sample holds 1, 5, 9 and 13, so m[0][0] becomes 28. In column 1 only 6, 10 and 14 are added, giving 30.",
        "Write `reduceMatrix2D()`. The rest of the program is given.",
      ],
      starter: c`#include <stdio.h>
#define SIZE 10

void reduceMatrix2D(int ar[][SIZE], int rowSize, int colSize);
void display(int ar[][SIZE], int rowSize, int colSize);

int main()
{
    int ar[SIZE][SIZE], rowSize, colSize;
    int i, j;

    printf("Enter row size of the 2D array: \n");
    scanf("%d", &rowSize);
    printf("Enter column size of the 2D array: \n");
    scanf("%d", &colSize);
    printf("Enter the matrix (%dx%d): \n", rowSize, colSize);
    for (i = 0; i < rowSize; i++)
        for (j = 0; j < colSize; j++)
            scanf("%d", &ar[i][j]);
    reduceMatrix2D(ar, rowSize, colSize);
    printf("reduceMatrix2D(): \n");
    display(ar, rowSize, colSize);
    return 0;
}

void display(int ar[][SIZE], int rowSize, int colSize)
{
    int l, m;
    for (l = 0; l < rowSize; l++) {
        for (m = 0; m < colSize; m++)
            printf("%d ", ar[l][m]);
        printf("\n");
    }
}

void reduceMatrix2D(int ar[][SIZE], int rowSize, int colSize)
{
    /* Write your code here */
}`,
      solution: c`#include <stdio.h>
#define SIZE 10

void reduceMatrix2D(int ar[][SIZE], int rowSize, int colSize);
void display(int ar[][SIZE], int rowSize, int colSize);

int main()
{
    int ar[SIZE][SIZE], rowSize, colSize;
    int i, j;

    printf("Enter row size of the 2D array: \n");
    scanf("%d", &rowSize);
    printf("Enter column size of the 2D array: \n");
    scanf("%d", &colSize);
    printf("Enter the matrix (%dx%d): \n", rowSize, colSize);
    for (i = 0; i < rowSize; i++)
        for (j = 0; j < colSize; j++)
            scanf("%d", &ar[i][j]);
    reduceMatrix2D(ar, rowSize, colSize);
    printf("reduceMatrix2D(): \n");
    display(ar, rowSize, colSize);
    return 0;
}

void display(int ar[][SIZE], int rowSize, int colSize)
{
    int l, m;
    for (l = 0; l < rowSize; l++) {
        for (m = 0; m < colSize; m++)
            printf("%d ", ar[l][m]);
        printf("\n");
    }
}

void reduceMatrix2D(int ar[][SIZE], int rowSize, int colSize)
{
    int r, c;
    for (c = 0; c < colSize; c++)
        for (r = c + 1; r < rowSize; r++) {
            ar[c][c] += ar[r][c];
            ar[r][c] = 0;
        }
}`,
      tests: [
        ["4\n4\n1 2 3 4\n5 6 7 8\n9 10 11 12\n13 14 15 16", "Enter row size of the 2D array:\nEnter column size of the 2D array:\nEnter the matrix (4x4):\nreduceMatrix2D():\n28 2 3 4\n0 30 7 8\n0 0 26 12\n0 0 0 16"],
        ["3\n3\n1 0 0\n2 2 0\n3 3 3", "Enter row size of the 2D array:\nEnter column size of the 2D array:\nEnter the matrix (3x3):\nreduceMatrix2D():\n6 0 0\n0 5 0\n0 0 3"],
        ["4\n4\n1 2 3 4\n7 8 9 10\n5 6 7 8\n11 12 13 14", "Enter row size of the 2D array:\nEnter column size of the 2D array:\nEnter the matrix (4x4):\nreduceMatrix2D():\n24 2 3 4\n0 26 9 10\n0 0 20 8\n0 0 0 14"],
        ["4\n4\n-5 -6 -7 -8\n3 4 5 6\n-1 -2 -3 -4\n6 7 8 9", "Enter row size of the 2D array:\nEnter column size of the 2D array:\nEnter the matrix (4x4):\nreduceMatrix2D():\n3 -6 -7 -8\n0 9 5 6\n0 0 5 -4\n0 0 0 9"],
      ],
      hints: ["Work one column at a time.", "In column c, the rows below the diagonal are r = c + 1 up to rowSize - 1. Add each to ar[c][c], then set it to 0."],
    },
    {
      slug: "second-largest",
      title: "Second largest",
      difficulty: "medium",
      statement: ["Write `secondLargest()`, which returns the second largest **distinct** value in an array. If all the values are equal, return -1. All values are positive.", "The input is n followed by n integers. For `5` and `4 9 9 2 7` print `7`."],
      starter: c`#include <stdio.h>
#define SIZE 20

int secondLargest(int ar[], int n)
{
    /* Write your code here */
    return 0;
}

${main1('printf("%d\\n", secondLargest(ar, n));')}`,
      solution: c`#include <stdio.h>
#define SIZE 20

int secondLargest(int ar[], int n)
{
    int i, first = -1, second = -1;
    for (i = 0; i < n; i++) {
        if (ar[i] > first) {
            second = first;
            first = ar[i];
        } else if (ar[i] < first && ar[i] > second)
            second = ar[i];
    }
    return second;
}

${main1('printf("%d\\n", secondLargest(ar, n));')}`,
      tests: [["5\n4 9 9 2 7", "7"], ["3\n5 5 5", "-1"], ["2\n1 2", "1"], ["4\n9 3 8 1", "8"], ["1\n6", "-1"]],
      hints: ["Keep two variables, first and second.", "When you find a new largest value, the old largest becomes second.", "Skip values equal to first."],
    },
    {
      slug: "transpose",
      title: "Transpose a matrix",
      difficulty: "medium",
      statement: ["Write `transpose()`, which transposes an n × n matrix in place: m[r][c] and m[c][r] change places.", "The input is n followed by the matrix."],
      starter: c`#include <stdio.h>
#define SIZE 10

void transpose(int m[][SIZE], int n)
{
    /* Write your code here */
}

int main()
{
    int m[SIZE][SIZE], n, r, c;
    scanf("%d", &n);
    for (r = 0; r < n; r++)
        for (c = 0; c < n; c++)
            scanf("%d", &m[r][c]);
    transpose(m, n);
    for (r = 0; r < n; r++) {
        for (c = 0; c < n; c++)
            printf("%d ", m[r][c]);
        printf("\n");
    }
    return 0;
}`,
      solution: c`#include <stdio.h>
#define SIZE 10

void transpose(int m[][SIZE], int n)
{
    int r, c, temp;
    for (r = 0; r < n; r++)
        for (c = r + 1; c < n; c++) {
            temp = m[r][c];
            m[r][c] = m[c][r];
            m[c][r] = temp;
        }
}

int main()
{
    int m[SIZE][SIZE], n, r, c;
    scanf("%d", &n);
    for (r = 0; r < n; r++)
        for (c = 0; c < n; c++)
            scanf("%d", &m[r][c]);
    transpose(m, n);
    for (r = 0; r < n; r++) {
        for (c = 0; c < n; c++)
            printf("%d ", m[r][c]);
        printf("\n");
    }
    return 0;
}`,
      tests: [["2\n1 2\n3 4", "1 3\n2 4"], ["3\n1 2 3\n4 5 6\n7 8 9", "1 4 7\n2 5 8\n3 6 9"], ["1\n5", "5"]],
      hints: ["If you visit every (r, c), each pair is swapped twice and nothing changes. Visit only one side of the diagonal."],
    },
  ],
};
