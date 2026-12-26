import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

export const cppBasics: TopicContent = {
  know: [
    "Write a C++ program with <iostream>, cin, cout and namespace std",
    "Use references for pass by reference, and const references",
    "Use std::string to build, compare and search text",
    "Overload functions, give default arguments, and write function templates",
    "Allocate with new and delete, and use nullptr",
  ],
  steps: [
    {
      title: "From C to C++",
      body: [
        "Almost everything you know from C still works: types, operators, if, loops, functions, arrays and pointers. C++ adds new ways to do things on top.",
        "- `#include <iostream>` provides `cout` and `cin`. C++ headers have no .h.",
        "- `cout << x` prints x, and `cin >> x` reads into x. There are no format specifiers and no &, because C++ knows each variable's type.",
        "- `endl` ends the line, and so does \"\\n\".",
        "- These names live in the namespace `std`. Either write `std::cout`, or put `using namespace std;` at the top.",
        "- There is a real `bool` type with values `true` and `false`, and `//` starts a one-line comment.",
        "Conversions work as in C, so 7 / 2 is still 3. The C++ way to write a cast is `static_cast<double>(x)`.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

int main()
{
    int a = 7, b = 2;
    bool bigger = a > b;

    cout << "a / b = " << a / b << endl;
    cout << "exact = " << static_cast<double>(a) / b << endl;
    cout << "bigger = " << bigger << endl;
    return 0;
}`,
        tryThis: "Remove the line using namespace std; and fix the errors by writing std:: where it is needed.",
      },
      task: {
        prompt: ["Read a width and a height (integers) and print `Area: ` followed by the area, using cin and cout."],
        starter: c`#include <iostream>
using namespace std;

int main()
{
    int width, height;
    // Write your code here

    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

int main()
{
    int width, height;
    cin >> width >> height;
    cout << "Area: " << width * height << endl;
    return 0;
}`,
        tests: [["3 4", "Area: 12"], ["10 10", "Area: 100"]],
        hints: ["Reads can be chained: cin >> width >> height;"],
        rules: [{ re: /cin\s*>>/, msg: "Read the input with cin." }, { re: /printf|scanf/, not: true, msg: "Use cin and cout here." }],
      },
    },
    {
      title: "References",
      body: [
        "A **reference** is another name for an existing variable: `int &r = x;`. Using r is exactly the same as using x. It must be initialised, and it can never refer to anything else afterwards.",
        "References make pass by reference simpler than in C. The parameter is `int &n`, the call is just `f(x)`, and the body uses n without any *.",
        "A `const` reference, such as `const string &s`, avoids making a copy and promises not to change the argument. It is the usual way to pass strings and other objects.",
        "Take care with &: in a declaration it means reference, and in an expression it means address-of.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

void swapInts(int &a, int &b)
{
    int temp = a;
    a = b;
    b = temp;
}

int main()
{
    int x = 1, y = 2;
    int &r = x;

    r = 10;                  // changes x
    swapInts(x, y);
    cout << x << " " << y << " " << r << endl;
    return 0;
}`,
        tryThis: "Remove both & from swapInts(). It still compiles, but what changes?",
      },
      task: {
        prompt: ["Write `divide()`, which passes back the quotient and the remainder through reference parameters."],
        starter: c`#include <iostream>
using namespace std;

// Write divide() here

int main()
{
    int a, b, q = 0, r = 0;
    cin >> a >> b;
    divide(a, b, q, r);
    cout << q << " r " << r << endl;
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

void divide(int a, int b, int &q, int &r)
{
    q = a / b;
    r = a % b;
}

int main()
{
    int a, b, q = 0, r = 0;
    cin >> a >> b;
    divide(a, b, q, r);
    cout << q << " r " << r << endl;
    return 0;
}`,
        tests: [["17 5", "3 r 2"], ["8 4", "2 r 0"], ["3 7", "0 r 3"]],
        hints: ["Only q and r need to be references."],
      },
    },
    {
      title: "Strings in C++",
      body: [
        "`#include <string>` gives you `string`, which manages its own memory and works with the ordinary operators:",
        "- `=` copies, `+` and `+=` join, and `==`, `<` and `>` compare the contents.",
        "- `s.length()` (or `s.size()`) gives the length, and `s[i]` is a character.",
        "- `s.substr(start, count)` returns part of the string.",
        "- `s.find(\"text\")` returns the position of the first match, or `string::npos` if there is none.",
        "`cin >> s` reads one word. `getline(cin, s)` reads a whole line and drops the new line.",
      ],
      example: {
        code: c`#include <iostream>
#include <string>
using namespace std;

int main()
{
    string first = "Ada", last = "Lovelace";
    string full = first + " " + last;

    cout << full << " has " << full.length() << " characters" << endl;
    cout << full.substr(4, 4) << endl;
    cout << full.find("Love") << endl;
    if (first < last)
        cout << first << " comes first" << endl;
    return 0;
}`,
      },
      task: {
        prompt: ["Read a full name on one line, such as `Ada Lovelace`, and print it as `Lovelace, Ada`. If there is no space, print the name unchanged."],
        starter: c`#include <iostream>
#include <string>
using namespace std;

int main()
{
    string name;
    getline(cin, name);
    // Write your code here

    return 0;
}`,
        solution: c`#include <iostream>
#include <string>
using namespace std;

int main()
{
    string name;
    getline(cin, name);
    size_t space = name.find(" ");
    if (space == string::npos)
        cout << name << endl;
    else
        cout << name.substr(space + 1) << ", " << name.substr(0, space) << endl;
    return 0;
}`,
        tests: [["Ada Lovelace", "Lovelace, Ada"], ["Plato", "Plato"], ["Alan Turing", "Turing, Alan"]],
        hints: ["Find the space with name.find(\" \").", "substr(0, space) is the part before it. substr(space + 1) is everything after it."],
      },
    },
    {
      title: "Overloading and default arguments",
      body: [
        "In C++, several functions can share a name if their **parameters** differ in number or type. The compiler picks the one that matches the call. This is **function overloading**.",
        "A different return type alone is not enough.",
        "A **default argument** is used when the call leaves that argument out: `void line(int n = 10, char ch = '-')`. Defaults must come last in the parameter list.",
      ],
      example: {
        code: c`#include <iostream>
#include <string>
using namespace std;

void show(int n)    { cout << "int " << n << endl; }
void show(double d) { cout << "double " << d << endl; }
void show(string s) { cout << "string " << s << endl; }

void line(int n = 5, char ch = '-')
{
    for (int i = 0; i < n; i++)
        cout << ch;
    cout << endl;
}

int main()
{
    show(3);
    show(3.5);
    show("three");
    line();
    line(3);
    line(8, '*');
    return 0;
}`,
        tryThis: "Add int show(int n) { return n; }. Why does the compiler refuse it?",
      },
      task: {
        prompt: ["Write two overloads of `area()`: one takes a side and returns a square's area, and the other takes a width and a height. All the values are ints."],
        starter: c`#include <iostream>
using namespace std;

// Write both versions of area() here

int main()
{
    int a, b;
    cin >> a >> b;
    cout << area(a) << " " << area(a, b) << endl;
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

int area(int side) { return side * side; }
int area(int width, int height) { return width * height; }

int main()
{
    int a, b;
    cin >> a >> b;
    cout << area(a) << " " << area(a, b) << endl;
    return 0;
}`,
        tests: [["3 5", "9 15"], ["10 2", "100 20"]],
        hints: ["Both functions are called area. Their numbers of parameters differ."],
      },
    },
    {
      title: "Function templates",
      body: [
        "If overloads would have identical bodies and differ only in type, write the function once as a **template**:",
        "`template <typename T>` followed by `T larger(T a, T b) { return a > b ? a : b; }`",
        "T stands for a type. The compiler works it out from the arguments, so larger(3, 5) uses int and larger(2.5, 1.5) uses double.",
        "Both arguments must agree on T: `larger(3, 2.5)` does not compile. You can state the type yourself with `larger<double>(3, 2.5)`.",
        "You may also see `template <class T>`, which means the same.",
      ],
      example: {
        code: c`#include <iostream>
#include <string>
using namespace std;

template <typename T>
T larger(T a, T b)
{
    return a > b ? a : b;
}

int main()
{
    cout << larger(3, 5) << endl;
    cout << larger(2.5, 1.5) << endl;
    cout << larger<string>("pear", "apple") << endl;
    return 0;
}`,
        tryThis: "Call larger(3, 2.5), read the error, then fix the call.",
      },
      task: {
        prompt: ["Write a template function `sumOf()` that returns the sum of an array of n elements of any numeric type."],
        starter: c`#include <iostream>
using namespace std;

// Write sumOf() here

int main()
{
    int a[3] = {1, 2, 3};
    double b[2];
    cin >> b[0] >> b[1];
    cout << sumOf(a, 3) << " " << sumOf(b, 2) << endl;
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

template <typename T>
T sumOf(const T ar[], int n)
{
    T sum = 0;
    for (int i = 0; i < n; i++)
        sum += ar[i];
    return sum;
}

int main()
{
    int a[3] = {1, 2, 3};
    double b[2];
    cin >> b[0] >> b[1];
    cout << sumOf(a, 3) << " " << sumOf(b, 2) << endl;
    return 0;
}`,
        tests: [["1.5 2.25", "6 3.75"], ["0.5 0.25", "6 0.75"]],
        hints: ["The parameters are T ar[] and int n.", "The running total must also have type T, or the decimals are lost."],
        rules: [{ re: /template\s*</, msg: "Write one template rather than two functions." }],
      },
    },
    {
      title: "new, delete and linked lists",
      body: [
        "C++ replaces malloc() and free() with operators that know the type:",
        "- `int *p = new int;` and `delete p;` for one object.",
        "- `int *ar = new int[n];` and `delete[] ar;` for an array. Match [] with [].",
        "`nullptr` is the C++ name for the null pointer.",
        "A `struct` can be used by name without a typedef. To change a head pointer inside a function, use a reference to a pointer, `Node *&head`, in place of C's `Node **head`.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

struct Node {
    int item;
    Node* next;
};

void insertFront(Node*& head, int item)
{
    Node* n = new Node;
    n->item = item;
    n->next = head;
    head = n;
}

int main()
{
    Node* head = nullptr;
    insertFront(head, 2);
    insertFront(head, 1);
    for (Node* p = head; p != nullptr; p = p->next)
        cout << p->item << " ";
    cout << endl;
    while (head) {
        Node* temp = head;
        head = head->next;
        delete temp;
    }
    return 0;
}`,
        tryThis: "Remove the & from Node*& head. Why is nothing printed?",
      },
      task: {
        prompt: ["Read n, allocate an array of n ints with new, read the values, print the largest, and release the array."],
        starter: c`#include <iostream>
using namespace std;

int main()
{
    int n;
    cin >> n;
    // Write your code here

    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

int main()
{
    int n;
    cin >> n;
    int* ar = new int[n];
    for (int i = 0; i < n; i++)
        cin >> ar[i];
    int best = ar[0];
    for (int i = 1; i < n; i++)
        if (ar[i] > best)
            best = ar[i];
    cout << best << endl;
    delete[] ar;
    return 0;
}`,
        tests: [["4\n3 8 2 5", "8"], ["1\n-6", "-6"], ["3\n-3 -1 -2", "-1"]],
        hints: ["int* ar = new int[n];", "Release it with delete[] ar;"],
        rules: [{ re: /new\s+int\s*\[/, msg: "Allocate the array with new int[n]." }, { re: /delete\s*\[\s*\]/, msg: "Release the array with delete[]." }],
      },
    },
  ],
  questions: [
    { kind: "output", code: c`int x = 5;
int &r = x;
int y = r;
r++;
y += 10;
cout << x << " " << y;`, answer: "6 15", why: "r is another name for x, so r++ changes x. y is a separate copy of the old value." },
    { kind: "output", code: c`void f(int a, int &b) {
    a = 100;
    b = a / 4;
}
int main() {
    int x = 1, y = 2;
    f(x, y);
    cout << x << " " << y;
    return 0;
}`, answer: "1 25", why: "a is a copy, so x is unchanged. b refers to y." },
    { kind: "output", code: c`string s = "program";
s += "ming";
cout << s.length() << " " << s.substr(3, 4);`, answer: "11 gram", why: "\"programming\" has 11 characters. substr(3, 4) takes 4 characters starting at index 3." },
    { kind: "output", code: c`void show(int n) { cout << "I" << n; }
void show(double d) { cout << "D" << d; }
int main() {
    show(7 / 2);
    show(7 / 2.0);
    return 0;
}`, answer: "I3D3.5", why: "7 / 2 is an int, so it selects the int version. 7 / 2.0 is a double." },
    { kind: "output", code: c`int add(int a, int b = 10, int c = 1) { return a + b * c; }
int main() {
    cout << add(1) << " " << add(1, 2) << " " << add(1, 2, 3);
    return 0;
}`, answer: "11 3 7", why: "Arguments left out take their defaults: 1 + 10 * 1, then 1 + 2 * 1, then 1 + 2 * 3." },
    { kind: "output", code: c`template <typename T>
T half(T x) { return x / 2; }
int main() {
    cout << half(5) << " " << half(5.0);
    return 0;
}`, answer: "2 2.5", why: "T is int in the first call, so the division drops the fraction. In the second call T is double." },
    { kind: "mcq", prompt: "What happens with this code?", code: c`template <typename T>
T larger(T a, T b) { return a > b ? a : b; }
int main() {
    cout << larger(3, 2.5);
    return 0;
}`, options: ["It does not compile", "It prints 3", "It prints 2.5", "It prints 0"], answer: 0, verify: "error", why: "T would have to be both int and double. Write larger<double>(3, 2.5)." },
    { kind: "mcq", prompt: "What happens with this code?", code: c`int &r;
int x = 5;
r = x;
cout << r;`, options: ["It does not compile, because a reference must be initialised", "It prints 5", "It prints the address of x", "It crashes"], answer: 0, verify: "error", why: "A reference is bound to a variable when it is declared." },
    { kind: "mcq", prompt: "Why declare a parameter as `const string &s`?", options: ["It avoids a copy and prevents changes to the argument", "It allows the function to change the argument", "It makes a private copy of the string", "It lets s be a null pointer"], answer: 0, why: "The reference avoids copying, and const promises not to modify it." },
    { kind: "mcq", prompt: "Memory came from `int *p = new int[20];`. How do you release it?", options: ["`delete[] p;`", "`delete p;`", "`free(p);`", "`delete p[20];`"], answer: 0, why: "new[] must be matched with delete[]." },
    { kind: "mcq", prompt: "Which pair of functions is a valid overload?", options: ["`int f(int)` and `int f(double)`", "`int f(int)` and `double f(int)`", "`int f(int a)` and `int f(int b)`", "`void f()` and `int f()`"], answer: 0, why: "The parameter lists must differ. The return type and the parameter names do not count." },
    { kind: "mcq", prompt: "Which reads a whole line, including spaces, into a string s?", options: ["`getline(cin, s);`", "`cin >> s;`", "`cin.getline(s);`", "`scanf(\"%s\", &s);`"], answer: 0, why: "cin >> s stops at the first space." },
  ],
  cards: [
    { front: "What is a reference?", back: "Another name for an existing variable: int &r = x;. It must be initialised and cannot be changed to refer to something else." },
    { front: "Pass by reference in C versus C++", back: "C: void f(int *n), called as f(&x), using *n. C++: void f(int &n), called as f(x), using n." },
    { front: "Why use const string &s as a parameter?", back: "It avoids copying the string and stops the function from changing it." },
    { front: "What is function overloading?", back: "Several functions with the same name but different parameter lists. The compiler chooses by the arguments." },
    { front: "Write a function template header", back: "Put it directly above the function, then use T as a type.", code: "template <typename T>\nT larger(T a, T b)\n{\n    return a > b ? a : b;\n}" },
    { front: "new and delete", back: "new int pairs with delete p. new int[n] pairs with delete[] p." },
    { front: "How does s.find(\"x\") say there is no match?", back: "It returns string::npos." },
    { front: "cin >> s versus getline(cin, s)", back: "cin >> s reads one word. getline() reads the whole line without the new line." },
    { front: "Node *&head", back: "A reference to a pointer. A function with this parameter can change the caller's head pointer." },
    { front: "Rule for default arguments", back: "They must come last in the parameter list, and they are used when the call leaves those arguments out." },
  ],
  problems: [
    {
      slug: "cal-area",
      title: "calArea templates",
      difficulty: "easy",
      official: "Sample C++ question 1",
      statement: [
        "Write two template functions, both called `calArea()`, that work for any numeric type. All the parameters of one call have the same type.",
        "- The area of a rectangle: length × width.",
        "- The area of a trapezoid: (b1 + b2) × h ÷ 2, where b1 and b2 are the top and bottom lengths and h is the height.",
        "main() tests them with ints and with doubles. (NTU's question gives no main(), so this one was written for this site.)",
      ],
      starter: c`#include <iostream>
using namespace std;

// Write the two calArea() templates here

int main()
{
    int l, w;
    double b1, b2, h;
    cin >> l >> w >> b1 >> b2 >> h;
    cout << "Rectangle: " << calArea(l, w) << endl;
    cout << "Trapezoid: " << calArea(b1, b2, h) << endl;
    return 0;
}`,
      solution: c`#include <iostream>
using namespace std;

template <typename T>
T calArea(T length, T width)
{
    return length * width;
}

template <typename T>
T calArea(T b1, T b2, T h)
{
    return (b1 + b2) * h / 2;
}

int main()
{
    int l, w;
    double b1, b2, h;
    cin >> l >> w >> b1 >> b2 >> h;
    cout << "Rectangle: " << calArea(l, w) << endl;
    cout << "Trapezoid: " << calArea(b1, b2, h) << endl;
    return 0;
}`,
      tests: [["4 5\n3.0 5.0 2.0", "Rectangle: 20\nTrapezoid: 8"], ["7 3\n1.5 2.5 3", "Rectangle: 21\nTrapezoid: 6"], ["1 1\n1 2 1", "Rectangle: 1\nTrapezoid: 1.5"]],
      hints: ["The two templates have the same name and different numbers of parameters, so they overload.", "Dividing by 2 last matters for ints: (1 / 2) would be 0."],
      rules: [{ re: /template\s*<[\s\S]*template\s*</, msg: "Write two function templates." }],
    },
    {
      slug: "array-to-list",
      title: "arrayToLinkedList",
      difficulty: "medium",
      official: "Sample C++ question 2",
      statement: [
        "Write `arrayToLinkedList()`, which turns an array of strings into a linked list. Insert the elements one by one at the **beginning** of the list, so the list ends up in reverse order.",
        "The array may be empty (size 0), in which case the list stays empty.",
        "Note the parameter `StringNode*& head`: a reference to the caller's head pointer.",
      ],
      starter: c`#include <iostream>
#include <string>
using namespace std;

struct StringNode {
    string name;
    StringNode* next;
};

void printList(StringNode* head) {
    StringNode* temp = head;
    cout << "Linked list: ";
    while (temp) {
        cout << temp->name << " -> ";
        temp = temp->next;
    }
    cout << "NULL" << endl;
}

void deleteList(StringNode*& head) {
    while (head) {
        StringNode* temp = head;
        head = head->next;
        delete temp;
    }
    head = nullptr;
}

void arrayToLinkedList(const string* arr, int size, StringNode*& head) {
    // Write your code here
}

int main() {
    string students[] = {"Alice", "Bob", "Charlie", "David"};
    int size = sizeof(students) / sizeof(students[0]);
    StringNode* head1 = nullptr;
    arrayToLinkedList(students, size, head1);
    printList(head1);

    string companyNames[] = {"Microsoft", "Google", "Tencent", "Alibaba", "HP"};
    size = sizeof(companyNames) / sizeof(companyNames[0]);
    StringNode* head2 = nullptr;
    arrayToLinkedList(companyNames, size, head2);
    printList(head2);

    StringNode* head3 = nullptr;
    arrayToLinkedList(nullptr, 0, head3);
    printList(head3);

    deleteList(head1);
    deleteList(head2);
    return 0;
}`,
      solution: c`#include <iostream>
#include <string>
using namespace std;

struct StringNode {
    string name;
    StringNode* next;
};

void printList(StringNode* head) {
    StringNode* temp = head;
    cout << "Linked list: ";
    while (temp) {
        cout << temp->name << " -> ";
        temp = temp->next;
    }
    cout << "NULL" << endl;
}

void deleteList(StringNode*& head) {
    while (head) {
        StringNode* temp = head;
        head = head->next;
        delete temp;
    }
    head = nullptr;
}

void arrayToLinkedList(const string* arr, int size, StringNode*& head) {
    for (int i = 0; i < size; i++) {
        StringNode* n = new StringNode;
        n->name = arr[i];
        n->next = head;
        head = n;
    }
}

int main() {
    string students[] = {"Alice", "Bob", "Charlie", "David"};
    int size = sizeof(students) / sizeof(students[0]);
    StringNode* head1 = nullptr;
    arrayToLinkedList(students, size, head1);
    printList(head1);

    string companyNames[] = {"Microsoft", "Google", "Tencent", "Alibaba", "HP"};
    size = sizeof(companyNames) / sizeof(companyNames[0]);
    StringNode* head2 = nullptr;
    arrayToLinkedList(companyNames, size, head2);
    printList(head2);

    StringNode* head3 = nullptr;
    arrayToLinkedList(nullptr, 0, head3);
    printList(head3);

    deleteList(head1);
    deleteList(head2);
    return 0;
}`,
      tests: [["", "Linked list: David -> Charlie -> Bob -> Alice -> NULL\nLinked list: HP -> Alibaba -> Tencent -> Google -> Microsoft -> NULL\nLinked list: NULL"]],
      hints: ["For each element: create a node with new, copy the string, link it to head, then move head.", "A loop from 0 while i < size handles the empty array without a special case."],
    },
  ],
};
