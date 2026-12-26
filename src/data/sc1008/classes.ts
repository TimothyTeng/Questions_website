import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

export const classes: TopicContent = {
  know: [
    "Define a class with private data and public methods, and create objects",
    "Write default, parameterised and initialiser-list constructors",
    "Say when constructors and destructors run, and in what order",
    "Use this, method chaining and const methods",
    "Declare, define and use static members",
    "Compare class with struct, and struct with union",
  ],
  steps: [
    {
      title: "Defining a class",
      body: [
        "A **class** bundles data (data members) with the functions that work on it (methods). An **object** is one instance of the class.",
        "- `private:` members can be used only inside the class. This is the default in a class.",
        "- `public:` members can be used from anywhere.",
        "Keeping the data private and offering public methods is called **encapsulation**. The class can check every change, so its data stays valid.",
        "Inside a method you use the data members by name. From outside you write `object.method()`. The class definition ends with a semicolon.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

class Counter {
private:
    int value = 0;

public:
    void increment() { value++; }
    int get() { return value; }
};

int main()
{
    Counter a, b;
    a.increment();
    a.increment();
    b.increment();
    cout << a.get() << " " << b.get() << endl;
    return 0;
}`,
        tryThis: "Write a.value = 100; in main() and read the error.",
      },
      task: {
        prompt: ["Write a class `Rectangle` with private width and height, a method `set(w, h)` that ignores the call if either value is negative, and a method `area()`. Both sides start at 0."],
        starter: c`#include <iostream>
using namespace std;

class Rectangle {
    // Write your code here
};

int main()
{
    Rectangle r;
    int w, h;
    cout << r.area() << endl;
    while (cin >> w >> h) {
        r.set(w, h);
        cout << r.area() << endl;
    }
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

class Rectangle {
private:
    int width = 0, height = 0;

public:
    void set(int w, int h)
    {
        if (w < 0 || h < 0)
            return;
        width = w;
        height = h;
    }
    int area() { return width * height; }
};

int main()
{
    Rectangle r;
    int w, h;
    cout << r.area() << endl;
    while (cin >> w >> h) {
        r.set(w, h);
        cout << r.area() << endl;
    }
    return 0;
}`,
        tests: [["3 4\n-1 5\n2 2", "0\n12\n12\n4"], ["6 7", "0\n42"]],
        hints: ["Everything in a class is private until you write public:", "Give the data members starting values: int width = 0;"],
      },
    },
    {
      title: "Constructors",
      body: [
        "A **constructor** runs automatically when an object is created. It has the same name as the class and no return type.",
        "- `Pen()` with no parameters is the **default constructor**, used by `Pen p;`.",
        "- `Pen(string c, double p)` is used by `Pen p(\"Blue\", 1.5);`.",
        "- A class can have several constructors, as long as their parameters differ.",
        "If you write no constructor at all, C++ supplies an empty default one. Once you write any constructor, that free one disappears.",
        "An **initialiser list** sets members before the body runs: `Pen(string c, double p) : color(c), price(p) {}`.",
        "Default arguments can cover both cases in one constructor: `Pen(string c = \"black\", double p = 10)`.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

class Point {
private:
    int x, y;

public:
    Point() : x(0), y(0) {}
    Point(int a, int b) : x(a), y(b) {}
    void print() { cout << "(" << x << ", " << y << ")" << endl; }
};

int main()
{
    Point p;
    Point q(3, 4);
    p.print();
    q.print();
    return 0;
}`,
        tryThis: "Delete the default constructor. Which line in main() stops compiling?",
      },
      task: {
        prompt: ["Write a class `Clock` whose constructor takes hours and minutes, both defaulting to 0. `print()` shows the time as `h:m`, such as `9:5`."],
        starter: c`#include <iostream>
using namespace std;

class Clock {
    // Write your code here
};

int main()
{
    int h, m;
    cin >> h >> m;
    Clock a;
    Clock b(h);
    Clock c(h, m);
    a.print();
    b.print();
    c.print();
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

class Clock {
private:
    int hours, minutes;

public:
    Clock(int h = 0, int m = 0) : hours(h), minutes(m) {}
    void print() { cout << hours << ":" << minutes << endl; }
};

int main()
{
    int h, m;
    cin >> h >> m;
    Clock a;
    Clock b(h);
    Clock c(h, m);
    a.print();
    b.print();
    c.print();
    return 0;
}`,
        tests: [["9 5", "0:0\n9:0\n9:5"], ["23 59", "0:0\n23:0\n23:59"]],
        hints: ["One constructor with two default arguments handles all three calls."],
      },
    },
    {
      title: "Destructors",
      body: [
        "A **destructor**, `~ClassName()`, runs automatically when an object is destroyed. It takes no parameters and returns nothing. Its usual job is to release what the object owns, such as memory from new.",
        "When does it run?",
        "- A local object is destroyed when its block ends.",
        "- An object made with new is destroyed when you delete it.",
        "- Objects in the same block are destroyed in the **reverse** of the order they were created.",
      ],
      example: {
        code: c`#include <iostream>
#include <string>
using namespace std;

class Noisy {
    string name;
public:
    Noisy(string n) : name(n) { cout << "+" << name << endl; }
    ~Noisy()                  { cout << "-" << name << endl; }
};

int main()
{
    Noisy a("a");
    Noisy* p = new Noisy("p");
    {
        Noisy b("b");
    }
    delete p;
    Noisy c("c");
    return 0;
}`,
        tryThis: "Predict all eight lines. Then remove delete p; and see which line goes missing.",
      },
      task: {
        prompt: ["Complete `IntArray`. The constructor allocates n ints, all set to 0, and the destructor frees them and prints `freed`."],
        starter: c`#include <iostream>
using namespace std;

class IntArray {
private:
    int* data;
    int size;

public:
    // Write the constructor and destructor here

    void set(int i, int v) { data[i] = v; }
    int sum()
    {
        int s = 0;
        for (int i = 0; i < size; i++)
            s += data[i];
        return s;
    }
};

int main()
{
    int n, v;
    cin >> n >> v;
    IntArray a(n);
    a.set(n - 1, v);
    cout << a.sum() << endl;
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

class IntArray {
private:
    int* data;
    int size;

public:
    IntArray(int n) : size(n)
    {
        data = new int[n];
        for (int i = 0; i < n; i++)
            data[i] = 0;
    }
    ~IntArray()
    {
        delete[] data;
        cout << "freed" << endl;
    }

    void set(int i, int v) { data[i] = v; }
    int sum()
    {
        int s = 0;
        for (int i = 0; i < size; i++)
            s += data[i];
        return s;
    }
};

int main()
{
    int n, v;
    cin >> n >> v;
    IntArray a(n);
    a.set(n - 1, v);
    cout << a.sum() << endl;
    return 0;
}`,
        tests: [["5 7", "7\nfreed"], ["1 -2", "-2\nfreed"]],
        hints: ["The constructor must also store n in size.", "Use delete[] to match new int[n]."],
        rules: [{ re: /~\s*IntArray/, msg: "Write a destructor, ~IntArray()." }, { re: /delete\s*\[\s*\]/, msg: "Free the array with delete[]." }],
      },
    },
    {
      title: "this, chaining and const methods",
      body: [
        "Inside a method, `this` is a pointer to the object the method was called on. It is useful when a parameter has the same name as a member: `this->price = price;`.",
        "**Method chaining**: if a method returns `*this` by reference, the next call can follow straight on, as in `p.setColor(\"Red\").setPrice(2);`. The return type must be `Pen&`. If it is just `Pen`, the next call changes a copy.",
        "A method marked `const`, such as `void display() const`, promises not to change the object. Only const methods can be called on a const object.",
        "A method can be declared in the class and defined outside it using `::`, as in `void Pen::display() const { ... }`.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

class Sum {
private:
    int total = 0;

public:
    Sum& add(int n)
    {
        total += n;
        return *this;
    }
    void print() const;
};

void Sum::print() const
{
    cout << total << endl;
}

int main()
{
    Sum s;
    s.add(1).add(2).add(3).print();
    s.print();
    return 0;
}`,
        tryThis: "Change Sum& add to Sum add. The two printed values no longer match. Why?",
      },
      task: {
        prompt: ["Write a class `Robot` that starts at 0. `forward(n)` and `back(n)` move it and can be chained. `position()` is a const method that returns where it is."],
        starter: c`#include <iostream>
using namespace std;

class Robot {
    // Write your code here
};

int main()
{
    int a, b;
    cin >> a >> b;
    Robot r;
    r.forward(a).back(b).forward(1);
    const Robot& view = r;
    cout << view.position() << endl;
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

class Robot {
private:
    int pos = 0;

public:
    Robot& forward(int n)
    {
        pos += n;
        return *this;
    }
    Robot& back(int n)
    {
        pos -= n;
        return *this;
    }
    int position() const { return pos; }
};

int main()
{
    int a, b;
    cin >> a >> b;
    Robot r;
    r.forward(a).back(b).forward(1);
    const Robot& view = r;
    cout << view.position() << endl;
    return 0;
}`,
        tests: [["10 3", "8"], ["0 5", "-4"]],
        hints: ["Return type Robot&, ending with return *this;", "position() needs const after its parentheses."],
      },
    },
    {
      title: "Static members",
      body: [
        "Each object has its own copy of ordinary data members. A `static` data member is **shared**: there is one copy for the whole class.",
        "- Declare it in the class: `static int count;`",
        "- Define it once outside: `int Student::count = 0;`",
        "A static method belongs to the class rather than to an object. Call it with `Student::getCount()`. It has no `this`, so it can use only static members directly.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

class Student {
private:
    static int count;
    int id;

public:
    Student() { id = ++count; }
    int getId() const { return id; }
    static int getCount() { return count; }
};

int Student::count = 0;

int main()
{
    cout << Student::getCount() << endl;
    Student a, b, c;
    cout << b.getId() << " of " << Student::getCount() << endl;
    return 0;
}`,
        tryThis: "Try to return id from getCount().",
      },
      task: {
        prompt: ["Write a class `Ticket` that counts the tickets that exist **right now**: creating one adds 1 and destroying one subtracts 1. `Ticket::alive()` returns the count."],
        starter: c`#include <iostream>
using namespace std;

class Ticket {
    // Write your code here
};

// Define the static member here

int main()
{
    int n;
    cin >> n;
    Ticket first;
    {
        Ticket second;
        Ticket* many = new Ticket[n];
        cout << Ticket::alive() << endl;
        delete[] many;
        cout << Ticket::alive() << endl;
    }
    cout << Ticket::alive() << endl;
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

class Ticket {
private:
    static int count;

public:
    Ticket() { count++; }
    ~Ticket() { count--; }
    static int alive() { return count; }
};

int Ticket::count = 0;

int main()
{
    int n;
    cin >> n;
    Ticket first;
    {
        Ticket second;
        Ticket* many = new Ticket[n];
        cout << Ticket::alive() << endl;
        delete[] many;
        cout << Ticket::alive() << endl;
    }
    cout << Ticket::alive() << endl;
    return 0;
}`,
        tests: [["3", "5\n2\n1"], ["10", "12\n2\n1"]],
        hints: ["Count up in the constructor and down in the destructor.", "Outside the class: int Ticket::count = 0;"],
        rules: [{ re: /\bstatic\b/, msg: "Use a static member." }],
      },
    },
    {
      title: "Structures and unions",
      body: [
        "In C++ a `struct` can have methods and constructors too. The only difference from a class is the default access: struct members are **public** by default and class members are **private**.",
        "A `union` looks like a struct, but all its members share the **same memory**. It is as large as its largest member, and only the member you wrote last holds a valid value. It saves memory when you need only one of several values at a time.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

struct Both { int i; char c[8]; };
union Either { int i; char c[8]; };

int main()
{
    cout << sizeof(Both) << " " << sizeof(Either) << endl;

    Either e;
    e.i = 65;
    cout << e.i << endl;
    e.c[0] = 'B';            // overwrites part of i
    cout << (e.i == 65) << endl;
    return 0;
}`,
        tryThis: "Add a double member to both and compare the sizes again.",
      },
    },
  ],
  questions: [
    { kind: "output", code: c`class A {
public:
    A() { cout << "1"; }
    ~A() { cout << "2"; }
};
int main() {
    A x;
    cout << "3";
    return 0;
}`, answer: "132", why: "The constructor runs at the declaration. The destructor runs when main() ends." },
    { kind: "output", code: c`class T {
    char n;
public:
    T(char c) : n(c) { cout << n; }
    ~T() { cout << n; }
};
int main() {
    T a('a');
    T b('b');
    return 0;
}`, answer: "abba", why: "Objects are destroyed in the reverse of the order they were created." },
    { kind: "output", code: c`class S {
public:
    static int n;
    S() { n += 2; }
};
int S::n = 1;
int main() {
    S a, b;
    a.n++;
    cout << b.n << " " << S::n;
    return 0;
}`, answer: "6 6", why: "There is one shared n: 1 + 2 + 2 + 1." },
    { kind: "output", code: c`class N {
    int v;
public:
    N(int x = 5) : v(x) {}
    N& twice() { v *= 2; return *this; }
    N& less() { v--; return *this; }
    int get() const { return v; }
};
int main() {
    N a, b(3);
    a.twice().less();
    b.less().twice();
    cout << a.get() << " " << b.get();
    return 0;
}`, answer: "9 4", why: "a: 5 * 2 - 1 = 9. b: (3 - 1) * 2 = 4. The calls in a chain run from left to right." },
    { kind: "output", code: c`class N {
    int v = 1;
public:
    N add() { v++; return *this; }
    int get() const { return v; }
};
int main() {
    N a;
    a.add().add().add();
    cout << a.get();
    return 0;
}`, answer: "2", why: "add() returns a copy, so only the first call changes a. The others change temporary copies." },
    { kind: "mcq", prompt: "What happens with this code?", code: c`class Box {
    int w = 3;
};
int main() {
    Box b;
    cout << b.w;
    return 0;
}`, options: ["It does not compile, because w is private", "It prints 3", "It prints 0", "It prints garbage"], answer: 0, verify: "error", why: "Class members are private unless you say otherwise. In a struct it would work." },
    { kind: "mcq", prompt: "What happens with this code?", code: c`class P {
public:
    P(int x) {}
};
int main() {
    P a;
    return 0;
}`, options: ["It does not compile, because P has no default constructor", "a is created with x = 0", "a is created with garbage in x", "It compiles, then crashes"], answer: 0, verify: "error", why: "Once you write any constructor, C++ no longer supplies a default one." },
    { kind: "mcq", prompt: "Which is a valid destructor for class Pen?", options: ["`~Pen()`", "`void ~Pen()`", "`~Pen(int n)`", "`delete Pen()`"], answer: 0, why: "A destructor has no return type and no parameters." },
    { kind: "mcq", prompt: "What must a method return so that `p.setA(1).setB(2)` changes p both times?", options: ["`*this`, with a reference return type", "`this`, with return type void", "A copy of the object", "The new value"], answer: 0, why: "Returning Pen& from return *this; keeps working on the same object." },
    { kind: "mcq", prompt: "What can a static method use directly?", options: ["Only the static members of its class", "All the members of every object", "Only private members", "The this pointer"], answer: 0, why: "It is not called on an object, so there is no this." },
    { kind: "mcq", prompt: "What is the only difference between struct and class in C++?", options: ["Default access: public in a struct, private in a class", "A struct cannot have methods", "A class cannot have public data", "A struct cannot have a constructor"], answer: 0, why: "Everything else works the same in both." },
    { kind: "mcq", prompt: "What is true of a union?", options: ["Its members share the same memory", "Every member keeps its own value", "Its size is the sum of its members' sizes", "It can hold only one type"], answer: 0, why: "Writing one member overwrites the others." },
  ],
  cards: [
    { front: "What is encapsulation?", back: "Keeping data private and giving access through public methods, so the class controls how its data changes." },
    { front: "What is a constructor?", back: "A function with the class's name and no return type that runs when an object is created." },
    { front: "When does C++ supply a default constructor?", back: "Only when the class has no constructors of its own." },
    { front: "Initialiser list", back: "Sets members before the constructor's body runs.", code: "Pen(string c, double p) : color(c), price(p) {}" },
    { front: "When does a destructor run?", back: "When a local object's block ends, or when delete is used on an object made with new. Objects in one block are destroyed in reverse order." },
    { front: "How do you make a method chainable?", back: "Return the object by reference.", code: "Pen& setPrice(double p)\n{\n    price = p;\n    return *this;\n}" },
    { front: "What does const mean after a method's parameters?", back: "The method does not change the object, so it can be called on const objects." },
    { front: "static data member", back: "One copy shared by all objects of the class. Declare it inside the class and define it outside: int Student::count = 0;" },
    { front: "struct versus class", back: "Members are public by default in a struct and private by default in a class." },
    { front: "struct versus union", back: "Struct members each have their own memory. Union members share it, so only the last one written is valid." },
  ],
  problems: [
    {
      slug: "pen",
      title: "Pen with method chaining",
      difficulty: "medium",
      official: "Sample C++ question 3",
      statement: [
        "Complete the class `Pen`.",
        "- The constructor sets the colour to black and the price to 10 by default. main() also creates a pen with its own colour and price.",
        "- `setColor()` and `setPrice()` change the pen and can be chained.",
        "- `display()` prints the colour and price in the format shown in the expected output.",
      ],
      starter: c`#include <iostream>
#include <string>
using namespace std;

class Pen {
private:
    string color;
    double price;

public:
    // TO-DO: write your constructor here

    Pen& setColor(string newColor) {
        // TO-DO

    }

    Pen& setPrice(double newPrice) {
        // TO-DO

    }

    void display() const {
        // TO-DO: print "Pen Color: ..." and "Price: $..."

    }
};

int main() {
    // Case 1: default pen
    Pen myDefaultPen;
    cout << "The pen information: " << endl;
    myDefaultPen.display();

    // Case 2: a pen with its own settings
    Pen myPen("Blue", 1.5);
    cout << endl;
    cout << "The pen information: " << endl;
    myPen.display();

    // Case 3: change the pen with method chaining
    cout << endl;
    cout << "The pen information: " << endl;
    myPen.setColor("Red")
        .setPrice(2.0)
        .display();

    return 0;
}`,
      solution: c`#include <iostream>
#include <string>
using namespace std;

class Pen {
private:
    string color;
    double price;

public:
    Pen(string c = "black", double p = 10) : color(c), price(p) {}

    Pen& setColor(string newColor) {
        color = newColor;
        return *this;
    }

    Pen& setPrice(double newPrice) {
        price = newPrice;
        return *this;
    }

    void display() const {
        cout << "Pen Color: " << color << endl;
        cout << "Price: $" << price << endl;
    }
};

int main() {
    // Case 1: default pen
    Pen myDefaultPen;
    cout << "The pen information: " << endl;
    myDefaultPen.display();

    // Case 2: a pen with its own settings
    Pen myPen("Blue", 1.5);
    cout << endl;
    cout << "The pen information: " << endl;
    myPen.display();

    // Case 3: change the pen with method chaining
    cout << endl;
    cout << "The pen information: " << endl;
    myPen.setColor("Red")
        .setPrice(2.0)
        .display();

    return 0;
}`,
      tests: [["", "The pen information:\nPen Color: black\nPrice: $10\n\nThe pen information:\nPen Color: Blue\nPrice: $1.5\n\nThe pen information:\nPen Color: Red\nPrice: $2"]],
      hints: ["main() calls the constructor with no arguments and with two. Default arguments cover both.", "Both setters end with return *this;"],
    },
    {
      slug: "bank-account",
      title: "Bank account",
      difficulty: "medium",
      statement: [
        "Write a class `Account` with a private balance.",
        "- `Account(double start)` sets the opening balance.",
        "- `bool withdraw(double amount)` returns false and changes nothing if the amount is not positive or is more than the balance.",
        "- `void deposit(double amount)` ignores amounts that are not positive.",
        "- `double getBalance() const` returns the balance.",
        "- `static int getFailures()` returns the number of failed withdrawals across all accounts.",
        "Each line of input is `d` or `w` and an amount.",
      ],
      starter: c`#include <iostream>
using namespace std;

class Account {
    // Write your code here
};

// Define any static member here

int main()
{
    Account a(100), other(5);
    char op;
    double amount;
    other.withdraw(6);
    while (cin >> op >> amount) {
        if (op == 'd')
            a.deposit(amount);
        else
            cout << (a.withdraw(amount) ? "ok" : "failed") << endl;
    }
    cout << a.getBalance() << endl;
    cout << Account::getFailures() << " failed" << endl;
    return 0;
}`,
      solution: c`#include <iostream>
using namespace std;

class Account {
private:
    double balance;
    static int failures;

public:
    Account(double start) : balance(start) {}
    bool withdraw(double amount)
    {
        if (amount <= 0 || amount > balance) {
            failures++;
            return false;
        }
        balance -= amount;
        return true;
    }
    void deposit(double amount)
    {
        if (amount > 0)
            balance += amount;
    }
    double getBalance() const { return balance; }
    static int getFailures() { return failures; }
};

int Account::failures = 0;

int main()
{
    Account a(100), other(5);
    char op;
    double amount;
    other.withdraw(6);
    while (cin >> op >> amount) {
        if (op == 'd')
            a.deposit(amount);
        else
            cout << (a.withdraw(amount) ? "ok" : "failed") << endl;
    }
    cout << a.getBalance() << endl;
    cout << Account::getFailures() << " failed" << endl;
    return 0;
}`,
      tests: [["w 30\nd 50\nw 500", "ok\nfailed\n120\n2 failed"], ["w 100", "ok\n0\n1 failed"], ["w -5\nd -5", "failed\n100\n2 failed"]],
      hints: ["The failure count is shared by all accounts, so it must be static.", "Define it once outside the class: int Account::failures = 0;"],
    },
  ],
};
