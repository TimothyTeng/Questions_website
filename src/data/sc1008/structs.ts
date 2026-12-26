import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

export const structs: TopicContent = {
  know: [
    "Define a structure, name it with typedef, and access members with .",
    "Loop over an array of structures to search, count or total",
    "Read and write members of nested structures",
    "Pass structures by value and by pointer, and use ->",
    "Define and use an enumerated type",
  ],
  steps: [
    {
      title: "Defining a structure",
      body: [
        "A structure groups related values of different types under one name. Each value is a **member**, reached with the dot operator.",
        "`struct student { int id; double gpa; };` defines a type. It creates no variable, and the semicolon after } is required.",
        "`typedef` gives a type a new name, so you can write `Student s;` instead of `struct student s;`.",
        "- Initialise in member order: `Student s = {101, \"Ann\", 4.5};`",
        "- Whole structures can be copied with `=`, including any arrays inside. They cannot be compared with ==, so compare member by member.",
        "- A char array member still needs strcpy(): `strcpy(s.name, \"Ann\");`",
      ],
      example: {
        code: c`#include <stdio.h>
#include <string.h>

typedef struct {
    int id;
    char name[20];
    double gpa;
} Student;

int main()
{
    Student a = {101, "Ann", 4.5};
    Student b = a;               /* copies every member */

    b.id = 102;
    strcpy(b.name, "Ben");
    printf("%d %s %.1f\n", a.id, a.name, a.gpa);
    printf("%d %s %.1f\n", b.id, b.name, b.gpa);
    return 0;
}`,
        tryThis: "Replace the strcpy() line with b.name = \"Ben\"; and read the error.",
      },
      task: {
        prompt: ["Define a type `Item` with members `name` (up to 19 characters), `price` (double) and `qty` (int), so that main() works."],
        starter: c`#include <stdio.h>

/* Define Item here */

int main()
{
    Item x;
    scanf("%s %lf %d", x.name, &x.price, &x.qty);
    printf("%s: %.2f\n", x.name, x.price * x.qty);
    return 0;
}`,
        solution: c`#include <stdio.h>

typedef struct {
    char name[20];
    double price;
    int qty;
} Item;

int main()
{
    Item x;
    scanf("%s %lf %d", x.name, &x.price, &x.qty);
    printf("%s: %.2f\n", x.name, x.price * x.qty);
    return 0;
}`,
        tests: [["pen 1.5 4", "pen: 6.00"], ["book 12.25 2", "book: 24.50"]],
        hints: ["typedef struct { ... } Item;", "19 characters plus '\\0' needs char name[20]."],
      },
    },
    {
      title: "Arrays of structures",
      body: [
        "`Student class[30];` is an array in which every element is a structure. Read `class[i].gpa` from left to right: take element i, then its gpa.",
        "The array patterns you know still work. Only the thing you compare changes, from ar[i] to ar[i].member.",
      ],
      example: {
        code: c`#include <stdio.h>

typedef struct {
    char name[20];
    int mark;
} Result;

int main()
{
    Result r[3] = {{"Ann", 72}, {"Ben", 48}, {"Cai", 91}};
    int i, passes = 0;

    for (i = 0; i < 3; i++)
        if (r[i].mark >= 50) {
            printf("%s passed\n", r[i].name);
            passes++;
        }
    printf("%d of 3\n", passes);
    return 0;
}`,
      },
      task: {
        prompt: ["Write `best()`, which returns the index of the result with the highest mark (the first one if there is a tie)."],
        starter: c`#include <stdio.h>

typedef struct {
    char name[20];
    int mark;
} Result;

int best(Result r[], int n)
{
    /* Write your code here */
    return -1;
}

int main()
{
    Result r[10];
    int n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%s %d", r[i].name, &r[i].mark);
    i = best(r, n);
    if (i >= 0)
        printf("%s %d\n", r[i].name, r[i].mark);
    return 0;
}`,
        solution: c`#include <stdio.h>

typedef struct {
    char name[20];
    int mark;
} Result;

int best(Result r[], int n)
{
    int i, top = 0;
    for (i = 1; i < n; i++)
        if (r[i].mark > r[top].mark)
            top = i;
    return top;
}

int main()
{
    Result r[10];
    int n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%s %d", r[i].name, &r[i].mark);
    i = best(r, n);
    if (i >= 0)
        printf("%s %d\n", r[i].name, r[i].mark);
    return 0;
}`,
        tests: [["3\nAnn 72\nBen 48\nCai 91", "Cai 91"], ["2\nDee 60\nEve 60", "Dee 60"], ["1\nFay 5", "Fay 5"]],
        hints: ["Compare r[i].mark with r[top].mark."],
      },
    },
    {
      title: "Pointers to structures",
      body: [
        "A structure passed to a function is copied, like any other value, so changes inside the function are lost. To change the original, pass its address.",
        "With `Student *p`, a member is `(*p).gpa`. The parentheses are needed because . binds more tightly than *. The arrow is shorthand for the same thing: `p->gpa`.",
        "Use `.` with a structure and `->` with a pointer to one.",
      ],
      example: {
        code: c`#include <stdio.h>

typedef struct {
    int x, y;
} Point;

void moveCopy(Point p)  { p.x += 10; }
void move(Point *p)     { p->x += 10; }

int main()
{
    Point a = {1, 2};

    moveCopy(a);
    printf("%d %d\n", a.x, a.y);
    move(&a);
    printf("%d %d\n", a.x, a.y);
    return 0;
}`,
        tryThis: "Rewrite p->x as (*p).x, then remove the parentheses.",
      },
      task: {
        prompt: ["Write `deposit()` and `withdraw()`. withdraw() returns 1 if the balance is enough, and otherwise returns 0 and leaves the balance unchanged."],
        starter: c`#include <stdio.h>

typedef struct {
    int number;
    double balance;
} Account;

/* Write deposit() and withdraw() here */

int main()
{
    Account a = {1, 100.0};
    double in, out;
    scanf("%lf %lf", &in, &out);
    deposit(&a, in);
    printf("%s\n", withdraw(&a, out) ? "ok" : "declined");
    printf("%.2f\n", a.balance);
    return 0;
}`,
        solution: c`#include <stdio.h>

typedef struct {
    int number;
    double balance;
} Account;

void deposit(Account *a, double amount)
{
    a->balance += amount;
}

int withdraw(Account *a, double amount)
{
    if (amount > a->balance)
        return 0;
    a->balance -= amount;
    return 1;
}

int main()
{
    Account a = {1, 100.0};
    double in, out;
    scanf("%lf %lf", &in, &out);
    deposit(&a, in);
    printf("%s\n", withdraw(&a, out) ? "ok" : "declined");
    printf("%.2f\n", a.balance);
    return 0;
}`,
        tests: [["50 120", "ok\n30.00"], ["0 100", "ok\n0.00"], ["10 500", "declined\n110.00"]],
        hints: ["Both take an Account * and a double.", "Inside, use a->balance."],
      },
    },
    {
      title: "Nested structures and enum",
      body: [
        "A member can itself be a structure. Chain the dots: `s.birth.year`. Through a pointer, only the first step is an arrow: `p->birth.year`.",
        "An **enumerated type** gives names to a set of integer constants: `typedef enum { MON, TUE, WED } Day;`. The values count up from 0, so TUE is 1. You can set a starting value, as in `{ JAN = 1, FEB }`, which makes FEB 2.",
      ],
      example: {
        code: c`#include <stdio.h>

typedef enum { RED, AMBER = 5, GREEN } Light;

typedef struct { int day, month, year; } Date;
typedef struct {
    char name[20];
    Date birth;
} Person;

int main()
{
    Person p = {"Ann", {9, 8, 2005}};
    Person *q = &p;

    q->birth.year++;
    printf("%s %d/%d/%d\n", p.name, p.birth.day, p.birth.month, p.birth.year);
    printf("%d %d %d\n", RED, AMBER, GREEN);
    return 0;
}`,
      },
      task: {
        prompt: ["Write `earlier()`, which returns 1 if date a comes before date b, and 0 otherwise."],
        starter: c`#include <stdio.h>

typedef struct { int day, month, year; } Date;
typedef struct { Date start, end; } Period;

int earlier(Date a, Date b)
{
    /* Write your code here */
    return 0;
}

int main()
{
    Period p;
    scanf("%d/%d/%d", &p.start.day, &p.start.month, &p.start.year);
    scanf("%d/%d/%d", &p.end.day, &p.end.month, &p.end.year);
    printf("%s\n", earlier(p.start, p.end) ? "valid" : "invalid");
    return 0;
}`,
        solution: c`#include <stdio.h>

typedef struct { int day, month, year; } Date;
typedef struct { Date start, end; } Period;

int earlier(Date a, Date b)
{
    if (a.year != b.year)
        return a.year < b.year;
    if (a.month != b.month)
        return a.month < b.month;
    return a.day < b.day;
}

int main()
{
    Period p;
    scanf("%d/%d/%d", &p.start.day, &p.start.month, &p.start.year);
    scanf("%d/%d/%d", &p.end.day, &p.end.month, &p.end.year);
    printf("%s\n", earlier(p.start, p.end) ? "valid" : "invalid");
    return 0;
}`,
        tests: [["1/2/2026 3/2/2026", "valid"], ["31/1/2026 1/2/2026", "valid"], ["5/5/2026 5/5/2026", "invalid"], ["1/12/2026 2/1/2026", "invalid"], ["9/9/2025 1/1/2026", "valid"]],
        hints: ["Compare the years first. Look at the months only if the years are equal, and the days only if the months are too."],
      },
    },
  ],
  questions: [
    { kind: "output", code: c`typedef struct { int x, y; } P;
void f(P p) { p.x = 50; }
void g(P *p) { p->y = 60; }
int main() {
    P a = {1, 2};
    f(a);
    g(&a);
    printf("%d %d", a.x, a.y);
    return 0;
}`, answer: "1 60", why: "f() changes a copy. g() changes the original through its address." },
    { kind: "output", code: c`typedef struct { int id; char name[10]; } S;
int main() {
    S a = {1, "Ann"}, b;
    b = a;
    b.name[0] = 'D';
    printf("%s %s", a.name, b.name);
    return 0;
}`, answer: "Ann Dnn", why: "Assigning a structure copies all of it, including the array inside, so changing b leaves a alone." },
    { kind: "output", code: c`enum Level { LOW = 3, MID, HIGH = 10, TOP };
int main() {
    printf("%d %d", MID, TOP);
    return 0;
}`, answer: "4 11", why: "Each name without a value is one more than the name before it." },
    { kind: "output", code: c`typedef struct { int a[3]; int n; } Box;
int main() {
    Box b[2] = {{{1, 2, 3}, 3}, {{4, 5, 6}, 2}};
    Box *p = b;
    p++;
    printf("%d %d", p->a[1], p->n);
    return 0;
}`, answer: "5 2", why: "p++ moves to the next structure, b[1]." },
    { kind: "output", code: c`typedef struct { int h, m; } Time;
typedef struct { Time start; int len; } Slot;
int main() {
    Slot s = {{10, 30}, 45};
    s.start.m += s.len;
    s.start.h += s.start.m / 60;
    s.start.m %= 60;
    printf("%d:%d", s.start.h, s.start.m);
    return 0;
}`, answer: "11:15", why: "The minutes become 75. That carries 1 into the hours and leaves 15." },
    { kind: "mcq", prompt: "`p` is a pointer to a Student. Which expression reads the gpa?", options: ["`p->gpa`", "`p.gpa`", "`*p.gpa`", "`p->*gpa`"], answer: 0, why: "p->gpa means (*p).gpa. *p.gpa is read as *(p.gpa), which is wrong." },
    { kind: "mcq", prompt: "What happens with this code?", code: c`typedef struct { int x; } A;
int main() {
    A a = {1}, b = {1};
    if (a == b) printf("same");
    return 0;
}`, options: ["It does not compile", "It prints same", "It prints nothing", "It crashes"], answer: 0, verify: "error", why: "Structures cannot be compared with ==. Compare their members." },
    { kind: "mcq", prompt: "What does typedef do?", options: ["Gives an existing type another name", "Creates a variable", "Allocates memory for a structure", "Converts one type to another"], answer: 0, why: "It creates no storage. It only introduces a new name for a type." },
    { kind: "mcq", prompt: "`list` is an array of structures with a member `name` (a char array). How do you read a name into element 2?", options: ["`scanf(\"%s\", list[2].name);`", "`scanf(\"%s\", &list.name[2]);`", "`scanf(\"%s\", list.name[2]);`", "`scanf(\"%s\", *list[2].name);`"], answer: 0, why: "Pick the element, then the member. name is an array, so it is already an address." },
    { kind: "mcq", prompt: "Why pass a large structure by pointer even when the function will not change it?", options: ["It avoids copying the whole structure", "Structures cannot be passed by value", "It makes the members global", "The . operator needs a pointer"], answer: 0, why: "Passing by value copies every member. A pointer is just one address." },
  ],
  cards: [
    { front: ". versus ->", back: "Use . with a structure and -> with a pointer to a structure. p->x means (*p).x." },
    { front: "Why does (*p).x need parentheses?", back: ". has higher precedence than *, so *p.x would mean *(p.x)." },
    { front: "What does typedef struct { ... } Point; give you?", back: "A type name, Point, that you can use to declare variables: Point a;" },
    { front: "Can you assign one structure to another? Compare them with ==?", back: "Assignment works and copies every member. == does not compile." },
    { front: "How do you set a char array member?", back: "With strcpy(s.name, \"Ann\"). s.name = \"Ann\" does not compile." },
    { front: "How do you reach a member of a nested structure?", back: "Chain the operators: s.birth.year, or p->birth.year through a pointer." },
    { front: "enum { A, B = 5, C }", back: "A is 0, B is 5 and C is 6." },
    { front: "What happens to a structure passed by value?", back: "The function gets a full copy. Changes to it are not seen by the caller." },
  ],
  problems: [
    {
      slug: "average-gpa",
      title: "Above-average students",
      difficulty: "medium",
      statement: ["Write two functions on an array of students:", "- `averageGpa()` returns the average GPA.", "- `printAbove()` prints the names of the students whose GPA is strictly above a given value, one per line."],
      starter: c`#include <stdio.h>

typedef struct {
    char name[20];
    double gpa;
} Student;

/* Write averageGpa() and printAbove() here */

int main()
{
    Student s[10];
    int n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%s %lf", s[i].name, &s[i].gpa);
    double avg = averageGpa(s, n);
    printf("%.2f\n", avg);
    printAbove(s, n, avg);
    return 0;
}`,
      solution: c`#include <stdio.h>

typedef struct {
    char name[20];
    double gpa;
} Student;

double averageGpa(Student s[], int n)
{
    int i;
    double sum = 0;
    for (i = 0; i < n; i++)
        sum += s[i].gpa;
    return sum / n;
}

void printAbove(Student s[], int n, double limit)
{
    int i;
    for (i = 0; i < n; i++)
        if (s[i].gpa > limit)
            printf("%s\n", s[i].name);
}

int main()
{
    Student s[10];
    int n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%s %lf", s[i].name, &s[i].gpa);
    double avg = averageGpa(s, n);
    printf("%.2f\n", avg);
    printAbove(s, n, avg);
    return 0;
}`,
      tests: [["3\nAnn 4.5\nBen 3.0\nCai 4.8", "4.10\nAnn\nCai"], ["2\nDee 4.0\nEve 4.0", "4.00"], ["1\nFay 2.5", "2.50"]],
      hints: ["Sum s[i].gpa into a double, then divide by n."],
    },
    {
      slug: "phonebook",
      title: "Phone book",
      difficulty: "medium",
      statement: ["Write `find()`, which searches a phone book by name and returns a **pointer** to the matching entry, or NULL if there is none. main() uses it to look up a number and change it.", "The input is n, then n lines of name and number, then a name and its new number."],
      starter: c`#include <stdio.h>
#include <string.h>

typedef struct {
    char name[20];
    int phone;
} Entry;

Entry *find(Entry book[], int n, char *name)
{
    /* Write your code here */
    return NULL;
}

int main()
{
    Entry book[10], *e;
    char name[20];
    int n, i, phone;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%s %d", book[i].name, &book[i].phone);
    scanf("%s %d", name, &phone);
    e = find(book, n, name);
    if (e == NULL)
        printf("not found\n");
    else {
        printf("was %d\n", e->phone);
        e->phone = phone;
    }
    for (i = 0; i < n; i++)
        printf("%s %d\n", book[i].name, book[i].phone);
    return 0;
}`,
      solution: c`#include <stdio.h>
#include <string.h>

typedef struct {
    char name[20];
    int phone;
} Entry;

Entry *find(Entry book[], int n, char *name)
{
    int i;
    for (i = 0; i < n; i++)
        if (strcmp(book[i].name, name) == 0)
            return &book[i];
    return NULL;
}

int main()
{
    Entry book[10], *e;
    char name[20];
    int n, i, phone;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%s %d", book[i].name, &book[i].phone);
    scanf("%s %d", name, &phone);
    e = find(book, n, name);
    if (e == NULL)
        printf("not found\n");
    else {
        printf("was %d\n", e->phone);
        e->phone = phone;
    }
    for (i = 0; i < n; i++)
        printf("%s %d\n", book[i].name, book[i].phone);
    return 0;
}`,
      tests: [["2\nAnn 111\nBen 222\nBen 999", "was 222\nAnn 111\nBen 999"], ["1\nAnn 111\nZoe 5", "not found\nAnn 111"], ["3\nA 1\nB 2\nC 3\nA 7", "was 1\nA 7\nB 2\nC 3"]],
      hints: ["Compare names with strcmp().", "Return &book[i], the address of the real element."],
    },
  ],
};
