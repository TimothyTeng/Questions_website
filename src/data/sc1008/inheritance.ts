import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

export const inheritance: TopicContent = {
  know: [
    "Derive a class, call the base constructor and use protected members",
    "Say what public, protected and private mean to a derived class",
    "Give the order of constructor and destructor calls",
    "Tell overloading from overriding",
    "Explain static versus dynamic binding, and why virtual matters",
    "Use multilevel and multiple inheritance, abstract classes and virtual destructors",
  ],
  steps: [
    {
      title: "Deriving a class",
      body: [
        "Inheritance builds a new class from an existing one. `class Student : public Person` makes Student the **derived** class and Person the **base** class. A Student has everything a Person has, plus its own members. Use it when \"a student **is a** person\" makes sense.",
        "Who can use a base class member?",
        "- `public`: everyone.",
        "- `protected`: the class itself and its derived classes.",
        "- `private`: only the class itself. A derived object still contains the member, but its code cannot use it directly.",
        "The derived constructor passes values to the base constructor in its initialiser list: `Student(string n, int i) : Person(n), id(i) {}`.",
      ],
      example: {
        code: c`#include <iostream>
#include <string>
using namespace std;

class Person {
protected:
    string name;
public:
    Person(string n) : name(n) {}
    void greet() const { cout << "I am " << name << endl; }
};

class Student : public Person {
    int id;
public:
    Student(string n, int i) : Person(n), id(i) {}
    void study() const { cout << name << " (" << id << ") is studying" << endl; }
};

int main()
{
    Student s("Ann", 101);
    s.greet();               // inherited
    s.study();
    return 0;
}`,
        tryThis: "Change protected to private. Which method stops compiling, and which still works?",
      },
      task: {
        prompt: ["Write a class `Car` derived from `Vehicle`. Its constructor takes the speed and the number of doors, and `print()` shows both, as in `60 km/h, 4 doors`. Do not change Vehicle."],
        starter: c`#include <iostream>
using namespace std;

class Vehicle {
private:
    int speed;
public:
    Vehicle(int s) : speed(s) {}
    int getSpeed() const { return speed; }
};

// Write Car here

int main()
{
    int s, d;
    cin >> s >> d;
    Car car(s, d);
    car.print();
    cout << car.getSpeed() << endl;
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

class Vehicle {
private:
    int speed;
public:
    Vehicle(int s) : speed(s) {}
    int getSpeed() const { return speed; }
};

class Car : public Vehicle {
private:
    int doors;
public:
    Car(int s, int d) : Vehicle(s), doors(d) {}
    void print() const
    {
        cout << getSpeed() << " km/h, " << doors << " doors" << endl;
    }
};

int main()
{
    int s, d;
    cin >> s >> d;
    Car car(s, d);
    car.print();
    cout << car.getSpeed() << endl;
    return 0;
}`,
        tests: [["60 4", "60 km/h, 4 doors\n60"], ["120 2", "120 km/h, 2 doors\n120"]],
        hints: ["class Car : public Vehicle { ... };", "speed is private in Vehicle, so use getSpeed().", "Vehicle has no default constructor, so call Vehicle(s) in the initialiser list."],
        rules: [{ re: /class\s+Car\s*:\s*public\s+Vehicle/, msg: "Derive Car from Vehicle with public inheritance." }],
      },
    },
    {
      title: "Order of construction",
      body: [
        "Building a derived object works from the base up: the base constructor runs first, then the derived one. Destruction goes the other way: derived first, then base.",
        "**Multilevel inheritance** is a chain, such as Animal, then Dog, then Puppy. The same rule applies all along it.",
        "If you do not call a base constructor in the initialiser list, the base's default constructor is used. If it has none, the program does not compile.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

class Animal {
public:
    Animal()  { cout << "Animal+ "; }
    ~Animal() { cout << "Animal- "; }
};
class Dog : public Animal {
public:
    Dog()  { cout << "Dog+ "; }
    ~Dog() { cout << "Dog- "; }
};
class Puppy : public Dog {
public:
    Puppy()  { cout << "Puppy+ "; }
    ~Puppy() { cout << "Puppy- "; }
};

int main()
{
    Puppy p;
    cout << endl;
    return 0;
}`,
      },
      task: {
        prompt: ["Complete the chain Shape, Box, ColoredBox. Each constructor passes on what its base needs. `describe()` in ColoredBox prints `label colour area`, such as `crate red 12`."],
        starter: c`#include <iostream>
#include <string>
using namespace std;

class Shape {
protected:
    string label;
public:
    Shape(string l) : label(l) {}
};

class Box : public Shape {
protected:
    int width, height;
public:
    // Write the constructor and area() here
};

class ColoredBox : public Box {
    // Write your code here
};

int main()
{
    string label, colour;
    int w, h;
    cin >> label >> colour >> w >> h;
    ColoredBox b(label, w, h, colour);
    b.describe();
    return 0;
}`,
        solution: c`#include <iostream>
#include <string>
using namespace std;

class Shape {
protected:
    string label;
public:
    Shape(string l) : label(l) {}
};

class Box : public Shape {
protected:
    int width, height;
public:
    Box(string l, int w, int h) : Shape(l), width(w), height(h) {}
    int area() const { return width * height; }
};

class ColoredBox : public Box {
private:
    string colour;
public:
    ColoredBox(string l, int w, int h, string c) : Box(l, w, h), colour(c) {}
    void describe() const
    {
        cout << label << " " << colour << " " << area() << endl;
    }
};

int main()
{
    string label, colour;
    int w, h;
    cin >> label >> colour >> w >> h;
    ColoredBox b(label, w, h, colour);
    b.describe();
    return 0;
}`,
        tests: [["crate red 3 4", "crate red 12"], ["tile blue 5 5", "tile blue 25"]],
        hints: ["A constructor calls only its direct base: ColoredBox calls Box, and Box calls Shape."],
      },
    },
    {
      title: "Overriding and virtual functions",
      body: [
        "A derived class **overrides** a method by defining it again with the same name and parameters. Compare that with **overloading**, where the names match but the parameters differ.",
        "A base class pointer can point to a derived object: `Person *p = &student;`. Which version does `p->display()` run?",
        "- Without `virtual`, the **pointer's** type decides, so it runs Person's version. This is static binding, fixed at compile time.",
        "- With `virtual`, the **object's** type decides, so it runs Student's version. This is dynamic binding, chosen while the program runs.",
        "Put `virtual` in the base class. Adding `override` in the derived class asks the compiler to check that you really are overriding something. References behave like pointers here.",
        "To run the base version from inside the derived one, name it: `Person::display();`.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

class Animal {
public:
    void name() const          { cout << "animal" << endl; }
    virtual void sound() const { cout << "..." << endl; }
};

class Cat : public Animal {
public:
    void name() const           { cout << "cat" << endl; }
    void sound() const override { cout << "meow" << endl; }
};

int main()
{
    Cat c;
    Animal* p = &c;

    p->name();        // not virtual: pointer type decides
    p->sound();       // virtual: object type decides
    c.name();
    return 0;
}`,
        tryThis: "Make name() virtual too. Then remove const from Cat's sound() and see what override catches.",
      },
      task: {
        prompt: ["`Manager` gets a 50% bonus on top of the ordinary pay. Make `pay()` work through a base class pointer. Manager's version must call Employee's version."],
        starter: c`#include <iostream>
using namespace std;

class Employee {
protected:
    double salary;
public:
    Employee(double s) : salary(s) {}
    double pay() const { return salary; }
};

// Write Manager here

int main()
{
    double s;
    cin >> s;
    Employee e(s);
    Manager m(s);
    Employee* staff[2] = {&e, &m};
    for (int i = 0; i < 2; i++)
        cout << staff[i]->pay() << endl;
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

class Employee {
protected:
    double salary;
public:
    Employee(double s) : salary(s) {}
    virtual double pay() const { return salary; }
};

class Manager : public Employee {
public:
    Manager(double s) : Employee(s) {}
    double pay() const override { return Employee::pay() * 1.5; }
};

int main()
{
    double s;
    cin >> s;
    Employee e(s);
    Manager m(s);
    Employee* staff[2] = {&e, &m};
    for (int i = 0; i < 2; i++)
        cout << staff[i]->pay() << endl;
    return 0;
}`,
        tests: [["1000", "1000\n1500"], ["20", "20\n30"]],
        hints: ["If both lines are the same, pay() is not virtual in Employee.", "Employee::pay() calls the base version."],
        rules: [{ re: /\bvirtual\b/, msg: "pay() must be virtual in Employee." }, { re: /Employee\s*::\s*pay\s*\(/, msg: "Call Employee::pay() from Manager's version." }],
      },
    },
    {
      title: "Polymorphism and abstract classes",
      body: [
        "**Polymorphism** means one call can behave differently depending on the object. A loop over `Shape *` pointers can call `area()` without knowing which shape each one is, and you can add new shapes without touching the loop.",
        "Sometimes the base version has no sensible answer. A **pure virtual** function, `virtual double area() const = 0;`, has no body. A class with one is **abstract**: you cannot create objects of it, and a derived class must override the function before it can be used.",
        "If you delete a derived object through a base pointer, the base destructor must be virtual: `virtual ~Shape() {}`. Otherwise the derived destructor may never run.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

class Shape {
public:
    virtual double area() const = 0;
    virtual ~Shape() { cout << "~Shape" << endl; }
};

class Square : public Shape {
    double side;
public:
    Square(double s) : side(s) {}
    double area() const override { return side * side; }
    ~Square() { cout << "~Square" << endl; }
};

int main()
{
    Shape* p = new Square(3);
    cout << p->area() << endl;
    delete p;
    return 0;
}`,
        tryThis: "Write Shape s; in main() and read the error.",
      },
      task: {
        prompt: ["Write `Rectangle` and `Circle` (use 3.0 for pi), both derived from the abstract class `Shape`. Then write `totalArea()`, which adds the areas of an array of n shapes."],
        starter: c`#include <iostream>
using namespace std;

class Shape {
public:
    virtual double area() const = 0;
    virtual ~Shape() {}
};

// Write Rectangle, Circle and totalArea() here

int main()
{
    double w, h, r;
    cin >> w >> h >> r;
    Shape* shapes[2] = {new Rectangle(w, h), new Circle(r)};
    cout << totalArea(shapes, 2) << endl;
    delete shapes[0];
    delete shapes[1];
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

class Shape {
public:
    virtual double area() const = 0;
    virtual ~Shape() {}
};

class Rectangle : public Shape {
    double width, height;
public:
    Rectangle(double w, double h) : width(w), height(h) {}
    double area() const override { return width * height; }
};

class Circle : public Shape {
    double radius;
public:
    Circle(double r) : radius(r) {}
    double area() const override { return 3.0 * radius * radius; }
};

double totalArea(Shape* shapes[], int n)
{
    double total = 0;
    for (int i = 0; i < n; i++)
        total += shapes[i]->area();
    return total;
}

int main()
{
    double w, h, r;
    cin >> w >> h >> r;
    Shape* shapes[2] = {new Rectangle(w, h), new Circle(r)};
    cout << totalArea(shapes, 2) << endl;
    delete shapes[0];
    delete shapes[1];
    return 0;
}`,
        tests: [["2 3 1", "9"], ["1 1 2", "13"], ["0.5 4 1", "5"]],
        hints: ["area() in both classes must match the base exactly, including const.", "The parameter is an array of pointers: Shape* shapes[]."],
      },
    },
    {
      title: "Multiple inheritance",
      body: [
        "A class can have more than one base: `class Amphibian : public Car, public Boat`. It gets the members of both.",
        "Base constructors run in the order the bases are listed after the colon in the class header.",
        "If both bases have a member with the same name, using it is **ambiguous** and does not compile. Say which one you mean: `a.Car::start();`.",
      ],
      example: {
        code: c`#include <iostream>
using namespace std;

class Printer {
public:
    void print() { cout << "printing" << endl; }
    void start() { cout << "printer on" << endl; }
};
class Scanner {
public:
    void scan()  { cout << "scanning" << endl; }
    void start() { cout << "scanner on" << endl; }
};
class Copier : public Printer, public Scanner {
public:
    void copy()
    {
        Printer::start();
        Scanner::start();
        scan();
        print();
    }
};

int main()
{
    Copier c;
    c.copy();
    return 0;
}`,
        tryThis: "Call c.start(); in main(), read the error, then fix the call.",
      },
      task: {
        prompt: ["Write `TeachingAssistant`, derived from both `Student` and `Tutor`. `summary()` prints the GPA and the hours, as in `gpa 4.5, 6 hours`."],
        starter: c`#include <iostream>
using namespace std;

class Student {
    double gpa;
public:
    Student(double g) : gpa(g) {}
    double info() const { return gpa; }
};

class Tutor {
    int hours;
public:
    Tutor(int h) : hours(h) {}
    int info() const { return hours; }
};

// Write TeachingAssistant here

int main()
{
    double g;
    int h;
    cin >> g >> h;
    TeachingAssistant ta(g, h);
    ta.summary();
    return 0;
}`,
        solution: c`#include <iostream>
using namespace std;

class Student {
    double gpa;
public:
    Student(double g) : gpa(g) {}
    double info() const { return gpa; }
};

class Tutor {
    int hours;
public:
    Tutor(int h) : hours(h) {}
    int info() const { return hours; }
};

class TeachingAssistant : public Student, public Tutor {
public:
    TeachingAssistant(double g, int h) : Student(g), Tutor(h) {}
    void summary() const
    {
        cout << "gpa " << Student::info() << ", " << Tutor::info() << " hours" << endl;
    }
};

int main()
{
    double g;
    int h;
    cin >> g >> h;
    TeachingAssistant ta(g, h);
    ta.summary();
    return 0;
}`,
        tests: [["4.5 6", "gpa 4.5, 6 hours"], ["3.75 10", "gpa 3.75, 10 hours"]],
        hints: ["Call both base constructors in the initialiser list.", "info() exists in both bases, so write Student::info() and Tutor::info()."],
      },
    },
  ],
  questions: [
    { kind: "output", code: c`class A {
public:
    void f() { cout << "A"; }
    virtual void g() { cout << "a"; }
};
class B : public A {
public:
    void f() { cout << "B"; }
    void g() override { cout << "b"; }
};
int main() {
    B obj;
    A *p = &obj;
    p->f();
    p->g();
    obj.f();
    return 0;
}`, answer: "AbB", why: "f() is not virtual, so the pointer's type A decides. g() is virtual, so the object's type B decides. obj.f() is called directly on a B." },
    { kind: "output", code: c`class A {
public:
    A() { cout << "1"; }
    ~A() { cout << "2"; }
};
class B : public A {
public:
    B() { cout << "3"; }
    ~B() { cout << "4"; }
};
int main() {
    B b;
    return 0;
}`, answer: "1342", why: "Construction goes base then derived. Destruction goes derived then base." },
    { kind: "output", code: c`class A {
public:
    virtual void hi() { cout << "A"; }
};
class B : public A {
public:
    void hi() override { A::hi(); cout << "B"; }
};
class C : public B {
public:
    void hi() override { B::hi(); cout << "C"; }
};
int main() {
    C c;
    A &r = c;
    r.hi();
    return 0;
}`, answer: "ABC", why: "The object is a C, so C's version runs. It calls B's version, which calls A's." },
    { kind: "output", code: c`class A {
public:
    virtual void f() { cout << "A"; }
};
class B : public A {
public:
    void f() override { cout << "B"; }
};
void byValue(A a) { a.f(); }
void byRef(A &a) { a.f(); }
int main() {
    B b;
    byValue(b);
    byRef(b);
    return 0;
}`, answer: "AB", why: "Passing by value copies only the A part, so the object really is an A. A reference still refers to the whole B." },
    { kind: "output", code: c`class P { public: P() { cout << "P"; } };
class Q { public: Q() { cout << "Q"; } };
class R : public Q, public P {
public:
    R() { cout << "R"; }
};
int main() {
    R r;
    return 0;
}`, answer: "QPR", why: "Base constructors run in the order listed in the class header: Q, then P." },
    { kind: "mcq", prompt: "What happens with this code?", code: c`class Shape {
public:
    virtual double area() = 0;
};
int main() {
    Shape s;
    return 0;
}`, options: ["It does not compile, because Shape is abstract", "s is created and its area is 0", "It compiles, then crashes", "area() returns garbage"], answer: 0, verify: "error", why: "A class with a pure virtual function cannot be instantiated." },
    { kind: "mcq", prompt: "What happens with this code?", code: c`class A {
    int x = 1;
};
class B : public A {
public:
    int get() { return x; }
};
int main() {
    B b;
    cout << b.get();
    return 0;
}`, options: ["It does not compile, because x is private to A", "It prints 1", "It prints 0", "It prints garbage"], answer: 0, verify: "error", why: "A derived class cannot use private base members directly. protected would allow it." },
    { kind: "mcq", prompt: "What happens with this code?", code: c`class X { public: void go() { cout << "X"; } };
class Y { public: void go() { cout << "Y"; } };
class Z : public X, public Y {};
int main() {
    Z z;
    z.go();
    return 0;
}`, options: ["It does not compile, because go() is ambiguous", "It prints X", "It prints Y", "It prints XY"], answer: 0, verify: "error", why: "Both bases supply go(). Write z.X::go() or z.Y::go()." },
    { kind: "mcq", prompt: "What is the difference between overloading and overriding?", options: ["Overloading: same name, different parameters. Overriding: a derived class redefines a base method with the same parameters", "Overloading happens only in derived classes", "Overriding needs different parameters", "They mean the same"], answer: 0, why: "Overloads are chosen by the arguments. Overrides are chosen by the class." },
    { kind: "mcq", prompt: "Which members of a base class can a derived class's methods use, but main() cannot?", options: ["protected", "public", "private", "static"], answer: 0, why: "protected means this class and the classes derived from it." },
    { kind: "mcq", prompt: "When does a base class need a virtual destructor?", options: ["When derived objects may be deleted through a base class pointer", "Whenever it has private members", "When it is never inherited from", "Only when it is abstract"], answer: 0, why: "Without it, the derived destructor may be skipped, so its resources leak." },
    { kind: "mcq", prompt: "What does dynamic binding mean?", options: ["The function to run is chosen while the program runs, from the object's actual type", "The function is chosen at compile time, from the pointer's type", "Memory is allocated with new", "Variables can change type"], answer: 0, why: "This is what virtual gives you when you call through a base pointer or reference." },
  ],
  cards: [
    { front: "public, protected and private", back: "public: usable anywhere. protected: the class and its derived classes. private: the class only." },
    { front: "How does a derived constructor call the base constructor?", back: "In its initialiser list.", code: "Student(string n, int a, int id)\n    : Person(n, a), studentID(id) {}" },
    { front: "Order of constructors and destructors", back: "Constructors: base first, then derived. Destructors: derived first, then base." },
    { front: "Overloading versus overriding", back: "Overloading: same name, different parameters. Overriding: a derived class redefines a base method with the same name and parameters." },
    { front: "What does virtual do?", back: "It makes a call through a base pointer or reference run the version for the object's actual type." },
    { front: "Static versus dynamic binding", back: "Static: chosen at compile time from the pointer's type. Dynamic: chosen at run time from the object's type, for virtual functions." },
    { front: "What is an abstract class?", back: "A class with at least one pure virtual function (= 0). You cannot create objects of it." },
    { front: "Why make a base destructor virtual?", back: "So that deleting a derived object through a base pointer also runs the derived destructor." },
    { front: "Multilevel versus multiple inheritance", back: "Multilevel is a chain: A, then B, then C. Multiple means one class has several direct bases: class C : public A, public B." },
    { front: "Two bases both have start(). How do you call one?", back: "Name the base: c.Printer::start();" },
  ],
  problems: [
    {
      slug: "person-student",
      title: "Person and Student",
      difficulty: "medium",
      official: "Sample C++ question 4",
      statement: [
        "Write a base class `Person` with a name and an age, and a class `Student` derived from it that adds a `studentID`.",
        "- `Person(string n, int a)` and `Student(string n, int a, int id)` are the constructors.",
        "- `void displayInfo() const` prints the details. Student overrides it to print the ID as well.",
        "The last call in main() goes through a `Person*` that points to a Student, and must still print the ID.",
      ],
      starter: c`#include <iostream>
#include <string>
using namespace std;

// Base class: Person
class Person {
    // TO-DO
};

// Derived class: Student
class Student : public Person {
    // TO-DO
};

int main() {
    Person p1("Bob", 18);
    p1.displayInfo();
    cout << endl;

    Student s1("Alice", 20, 12345);
    s1.displayInfo();
    cout << endl;

    Person* p = &s1;
    p->displayInfo();

    return 0;
}`,
      solution: c`#include <iostream>
#include <string>
using namespace std;

// Base class: Person
class Person {
protected:
    string name;
    int age;
public:
    Person(string n, int a) : name(n), age(a) {}
    virtual void displayInfo() const {
        cout << "Name: " << name << endl;
        cout << "Age: " << age << endl;
    }
};

// Derived class: Student
class Student : public Person {
private:
    int studentID;
public:
    Student(string n, int a, int id) : Person(n, a), studentID(id) {}
    void displayInfo() const override {
        Person::displayInfo();
        cout << "Student ID: " << studentID << endl;
    }
};

int main() {
    Person p1("Bob", 18);
    p1.displayInfo();
    cout << endl;

    Student s1("Alice", 20, 12345);
    s1.displayInfo();
    cout << endl;

    Person* p = &s1;
    p->displayInfo();

    return 0;
}`,
      tests: [["", "Name: Bob\nAge: 18\n\nName: Alice\nAge: 20\nStudent ID: 12345\n\nName: Alice\nAge: 20\nStudent ID: 12345"]],
      hints: ["The last block needs dynamic binding, so displayInfo() must be virtual in Person.", "Call Person::displayInfo() from Student's version so you do not repeat the code."],
    },
    {
      slug: "ticket-prices",
      title: "Ticket prices",
      difficulty: "medium",
      statement: [
        "Write an abstract class `Ticket` with a protected base price, a pure virtual `price()` and a virtual destructor. Then derive:",
        "- `AdultTicket`: the full base price.",
        "- `ChildTicket`: half the base price.",
        "- `GroupTicket`: takes a base price and a number of people. It charges the full price for everyone, less 10% in total for 5 people or more.",
        "The input is a base price and a group size.",
      ],
      starter: c`#include <iostream>
#include <vector>
using namespace std;

// Write your classes here

int main()
{
    double base;
    int people;
    cin >> base >> people;
    vector<Ticket*> tickets;
    tickets.push_back(new AdultTicket(base));
    tickets.push_back(new ChildTicket(base));
    tickets.push_back(new GroupTicket(base, people));
    double total = 0;
    for (Ticket* t : tickets) {
        cout << t->price() << endl;
        total += t->price();
    }
    cout << "Total " << total << endl;
    for (Ticket* t : tickets)
        delete t;
    return 0;
}`,
      solution: c`#include <iostream>
#include <vector>
using namespace std;

class Ticket {
protected:
    double base;
public:
    Ticket(double b) : base(b) {}
    virtual double price() const = 0;
    virtual ~Ticket() {}
};

class AdultTicket : public Ticket {
public:
    AdultTicket(double b) : Ticket(b) {}
    double price() const override { return base; }
};

class ChildTicket : public Ticket {
public:
    ChildTicket(double b) : Ticket(b) {}
    double price() const override { return base / 2; }
};

class GroupTicket : public Ticket {
    int people;
public:
    GroupTicket(double b, int n) : Ticket(b), people(n) {}
    double price() const override
    {
        double full = base * people;
        return people >= 5 ? full * 0.9 : full;
    }
};

int main()
{
    double base;
    int people;
    cin >> base >> people;
    vector<Ticket*> tickets;
    tickets.push_back(new AdultTicket(base));
    tickets.push_back(new ChildTicket(base));
    tickets.push_back(new GroupTicket(base, people));
    double total = 0;
    for (Ticket* t : tickets) {
        cout << t->price() << endl;
        total += t->price();
    }
    cout << "Total " << total << endl;
    for (Ticket* t : tickets)
        delete t;
    return 0;
}`,
      tests: [["10 5", "10\n5\n45\nTotal 60"], ["20 4", "20\n10\n80\nTotal 110"], ["8 10", "8\n4\n72\nTotal 84"]],
      hints: ["Make price() const in every class, so that the overrides match.", "Each derived constructor passes the base price to Ticket."],
    },
  ],
};
