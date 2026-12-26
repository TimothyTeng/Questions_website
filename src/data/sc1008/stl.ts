import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

export const stl: TopicContent = {
  know: [
    "Choose between a C array, std::array and std::vector",
    "Create, grow, shrink and traverse a vector",
    "Traverse with an index, an iterator and a range-based for loop",
    "Pass vectors by reference or const reference",
    "Use sort() and accumulate(), and handle an empty vector",
  ],
  steps: [
    {
      title: "std::array",
      body: [
        "The Standard Template Library (STL) is a set of ready-made containers and algorithms. They are templates, so you give the element type in angle brackets.",
        "`array<int, 5> a;` from `<array>` is a fixed-size array that behaves like a proper object:",
        "- It knows its size: `a.size()`.",
        "- It can be copied with = and compared with ==.",
        "- `a[i]` does not check the index. `a.at(i)` does, and stops with an error if i is out of range.",
        "The size is part of the type and has to be known when the program is compiled.",
      ],
      example: {
        code: c`#include <iostream>
#include <array>
using namespace std;

int main()
{
    array<int, 4> a = {4, 8, 15, 16};
    array<int, 4> b = a;

    b[0] = 99;
    cout << a[0] << " " << b[0] << " " << a.size() << endl;
    cout << (a == b ? "same" : "different") << endl;
    cout << a.at(10) << endl;     // checked: stops here
    return 0;
}`,
        tryThis: "Read the error message, then change a.at(10) to a.at(3).",
      },
      task: {
        prompt: ["Read 5 integers into an `array<int, 5>` and print how many are above their average."],
        starter: c`#include <iostream>
#include <array>
using namespace std;

int main()
{
    array<int, 5> a;
    // Write your code here

    return 0;
}`,
        solution: c`#include <iostream>
#include <array>
using namespace std;

int main()
{
    array<int, 5> a;
    int sum = 0, above = 0;
    for (size_t i = 0; i < a.size(); i++) {
        cin >> a[i];
        sum += a[i];
    }
    double average = static_cast<double>(sum) / a.size();
    for (size_t i = 0; i < a.size(); i++)
        if (a[i] > average)
            above++;
    cout << above << endl;
    return 0;
}`,
        tests: [["1 2 3 4 5", "2"], ["5 5 5 5 5", "0"], ["0 0 0 0 9", "1"], ["1 1 1 2 2", "2"]],
        hints: ["You need two passes: one to find the average and one to count.", "Watch out for integer division when you compute the average."],
      },
    },
    {
      title: "std::vector",
      body: [
        "A `vector` from `<vector>` is an array that grows and shrinks while the program runs, and manages its own memory.",
        "- `vector<int> v;` is empty. `vector<int> v(5);` has five zeros. `vector<int> v = {1, 2};` has two elements.",
        "- `v.push_back(x)` adds x at the end, and `v.pop_back()` removes the last element.",
        "- `v.size()`, `v.empty()`, `v.front()`, `v.back()` and `v.clear()` do what their names say.",
        "- `v[i]` is unchecked, and `v.at(i)` is checked.",
        "You cannot add elements with []. On an empty vector, `v[0] = 5;` is an error: use push_back().",
      ],
      example: {
        code: c`#include <iostream>
#include <vector>
using namespace std;

int main()
{
    vector<int> v;

    for (int i = 1; i <= 4; i++)
        v.push_back(i * 10);
    v.pop_back();
    cout << v.size() << " " << v.front() << " " << v.back() << endl;
    v.clear();
    cout << (v.empty() ? "empty" : "not empty") << endl;
    return 0;
}`,
      },
      task: {
        prompt: ["Read integers until the input ends. Store only the even ones in a vector, then print how many there are and the last one. If there are none, print `none`."],
        starter: c`#include <iostream>
#include <vector>
using namespace std;

int main()
{
    vector<int> evens;
    int x;
    while (cin >> x) {
        // Write your code here

    }
    // and here

    return 0;
}`,
        solution: c`#include <iostream>
#include <vector>
using namespace std;

int main()
{
    vector<int> evens;
    int x;
    while (cin >> x) {
        if (x % 2 == 0)
            evens.push_back(x);
    }
    if (evens.empty())
        cout << "none" << endl;
    else
        cout << evens.size() << " " << evens.back() << endl;
    return 0;
}`,
        tests: [["1 2 3 4 5 6 7", "3 6"], ["1 3 5", "none"], ["8", "1 8"], ["", "none"]],
        hints: ["push_back() inside the loop, when x % 2 == 0.", "Check empty() before you use back()."],
      },
    },
    {
      title: "Iterators and range-based for",
      body: [
        "An **iterator** points to an element of a container and works much like a pointer: `*it` is the element and `++it` moves to the next one.",
        "- `v.begin()` points to the first element.",
        "- `v.end()` points just **past** the last one. Never dereference it. If begin() == end(), the vector is empty.",
        "`for (vector<int>::iterator it = v.begin(); it != v.end(); ++it)` is the full form. `auto it = v.begin()` lets the compiler fill in the type. For a const vector the type is `vector<int>::const_iterator`.",
        "The **range-based for** is shorter: `for (int x : v)` gives you a copy of each element, and `for (int &x : v)` lets you change them.",
      ],
      example: {
        code: c`#include <iostream>
#include <vector>
using namespace std;

int main()
{
    vector<int> v = {1, 2, 3};

    for (int x : v)
        x *= 10;                 // changes a copy
    for (vector<int>::iterator it = v.begin(); it != v.end(); ++it)
        cout << *it << " ";
    cout << endl;

    for (int& x : v)
        x *= 10;                 // changes the vector
    for (auto it = v.begin(); it != v.end(); ++it)
        cout << *it << " ";
    cout << endl;
    return 0;
}`,
      },
      task: {
        prompt: ["Write `printAll()`, which prints each element followed by a space, using an **iterator**. The parameter is a const reference."],
        starter: c`#include <iostream>
#include <vector>
using namespace std;

void printAll(const vector<int>& v)
{
    // Write your code here
}

int main()
{
    vector<int> v;
    int x;
    while (cin >> x)
        v.push_back(x);
    cout << "[ ";
    printAll(v);
    cout << "]" << endl;
    return 0;
}`,
        solution: c`#include <iostream>
#include <vector>
using namespace std;

void printAll(const vector<int>& v)
{
    for (vector<int>::const_iterator it = v.begin(); it != v.end(); ++it)
        cout << *it << " ";
}

int main()
{
    vector<int> v;
    int x;
    while (cin >> x)
        v.push_back(x);
    cout << "[ ";
    printAll(v);
    cout << "]" << endl;
    return 0;
}`,
        tests: [["3 1 2", "[ 3 1 2 ]"], ["", "[ ]"], ["7", "[ 7 ]"]],
        hints: ["Loop while it != v.end().", "Because v is const, use const_iterator or auto."],
        rules: [{ re: /\.\s*c?begin\s*\(/, msg: "Traverse with an iterator, starting at begin()." }],
      },
    },
    {
      title: "Algorithms and passing vectors",
      body: [
        "Algorithms work on a range given by two iterators:",
        "- `sort(v.begin(), v.end());` from `<algorithm>` sorts in ascending order.",
        "- `accumulate(v.begin(), v.end(), 0)` from `<numeric>` adds the elements to a starting value. The type of that starting value decides the type of the result, so use `0.0` when you want a double.",
        "A vector is **copied** when passed by value, unlike a C array. Use `vector<int> &v` to change the caller's vector, and `const vector<int> &v` to read it without copying.",
        "Handle the empty vector: an average would divide by zero.",
      ],
      example: {
        code: c`#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

void addCopy(vector<int> v) { v.push_back(0); }
void addRef(vector<int>& v) { v.push_back(0); }

int main()
{
    vector<int> v = {5, 3, 9};

    addCopy(v);
    cout << v.size() << endl;
    addRef(v);
    cout << v.size() << endl;

    sort(v.begin(), v.end());
    for (int x : v)
        cout << x << " ";
    cout << endl << accumulate(v.begin(), v.end(), 0) << endl;
    return 0;
}`,
      },
      task: {
        prompt: ["Write `median()`. Sort the vector, then return the middle value, or the average of the two middle values when the size is even. Return 0 for an empty vector. The caller's vector must not change."],
        starter: c`#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

// Write median() here

int main()
{
    vector<int> v;
    int x;
    while (cin >> x)
        v.push_back(x);
    cout << median(v) << endl;
    if (!v.empty())
        cout << "first is still " << v[0] << endl;
    return 0;
}`,
        solution: c`#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

double median(vector<int> v)
{
    if (v.empty())
        return 0;
    sort(v.begin(), v.end());
    int n = v.size();
    if (n % 2 == 1)
        return v[n / 2];
    return (v[n / 2 - 1] + v[n / 2]) / 2.0;
}

int main()
{
    vector<int> v;
    int x;
    while (cin >> x)
        v.push_back(x);
    cout << median(v) << endl;
    if (!v.empty())
        cout << "first is still " << v[0] << endl;
    return 0;
}`,
        tests: [["9 1 5", "5\nfirst is still 9"], ["4 1 2 3", "2.5\nfirst is still 4"], ["", "0"], ["7", "7\nfirst is still 7"]],
        hints: ["Here, passing by value is what you want: you sort the copy.", "The return type is double."],
        rules: [{ re: /\bsort\s*\(/, msg: "Sort with std::sort()." }],
      },
    },
  ],
  questions: [
    { kind: "output", code: c`vector<int> v = {1, 2, 3};
v.push_back(4);
v[0] = v.back();
v.pop_back();
cout << v.size() << " " << v[0];`, answer: "3 4", why: "Pushing makes 4 elements, v[0] becomes 4, and popping leaves 3." },
    { kind: "output", code: c`vector<int> v(3);
v.push_back(7);
cout << v.size() << " " << v[0] << " " << v[3];`, answer: "4 0 7", why: "vector<int> v(3) already contains three zeros. push_back() adds after them." },
    { kind: "output", code: c`vector<int> v = {3, 1, 2};
sort(v.begin(), v.end());
vector<int>::iterator it = v.begin();
++it;
cout << *it << " " << *(v.end() - 1);`, answer: "2 3", why: "After sorting: 1 2 3. it points to the second element, and end() - 1 to the last." },
    { kind: "output", code: c`void f(vector<int> v) { v[0] = 100; }
void g(vector<int> &v) { v[1] = 200; }
int main() {
    vector<int> v = {1, 2};
    f(v);
    g(v);
    cout << v[0] << " " << v[1];
    return 0;
}`, answer: "1 200", why: "f() receives a copy of the vector. g() works on the original." },
    { kind: "output", code: c`vector<int> v = {1, 2, 3};
for (int x : v) x += 5;
for (int &x : v) x *= 2;
int s = 0;
for (int x : v) s += x;
cout << s;`, answer: "12", why: "The first loop changes copies. The second doubles the real elements: 2 + 4 + 6." },
    { kind: "output", code: c`vector<string> w = {"pear", "fig", "apple"};
sort(w.begin(), w.end());
cout << w[0] << " " << w[2].size();`, answer: "apple 4", why: "Strings sort alphabetically: apple, fig, pear. \"pear\" has 4 characters." },
    { kind: "mcq", prompt: "Where does `v.end()` point?", options: ["Just past the last element", "At the last element", "At the first element", "At a null pointer"], answer: 0, why: "That is why loops use it != v.end(), and why *v.end() is an error." },
    { kind: "mcq", prompt: "`vector<int> v;` is empty. What is the correct way to store 5 in it?", options: ["`v.push_back(5);`", "`v[0] = 5;`", "`v = 5;`", "`v.at(0) = 5;`"], answer: 0, why: "[] and at() only reach elements that already exist." },
    { kind: "mcq", prompt: "Which parameter lets a function read a large vector without copying or changing it?", options: ["`const vector<int> &v`", "`vector<int> v`", "`vector<int> &v`", "`vector<int> v[]`"], answer: 0, why: "The reference avoids the copy, and const prevents changes." },
    { kind: "mcq", prompt: "What is the difference between `v[i]` and `v.at(i)`?", options: ["at() checks that i is in range, and [] does not", "[] checks the range, and at() does not", "at() returns a copy", "There is no difference"], answer: 0, why: "An invalid index with [] is undefined behaviour. at() reports the error." },
    { kind: "mcq", prompt: "Which can grow while the program runs?", options: ["`vector<int> a;`", "`array<int, 5> a;`", "`int a[5];`", "All of them"], answer: 0, why: "The sizes of a C array and of std::array are fixed at compile time." },
  ],
  cards: [
    { front: "std::array versus std::vector", back: "array has a fixed size known at compile time: array<int, 5>. vector grows and shrinks while the program runs: vector<int>." },
    { front: "How do you add to and remove from the end of a vector?", back: "v.push_back(x) adds, and v.pop_back() removes." },
    { front: "What does v.end() refer to?", back: "The position just past the last element. Do not dereference it." },
    { front: "Loop through a vector with an iterator", back: "Or let the compiler work out the type with auto.", code: "for (vector<int>::iterator it = v.begin();\n     it != v.end(); ++it)\n    cout << *it << \" \";" },
    { front: "for (int x : v) versus for (int &x : v)", back: "The first gives copies. The second gives references, so you can change the elements." },
    { front: "How do you sort a vector?", back: "#include <algorithm>, then sort(v.begin(), v.end());" },
    { front: "How do you add up a vector with the STL?", back: "#include <numeric>, then accumulate(v.begin(), v.end(), 0). Use 0.0 to get a double." },
    { front: "What happens when a vector is passed by value?", back: "The whole vector is copied. Pass vector<int> & to change it, or const vector<int> & to read it." },
    { front: "What must you check before computing the average of a vector?", back: "That it is not empty, or you divide by zero." },
  ],
  problems: [
    {
      slug: "daily-sales",
      title: "Café daily sales",
      difficulty: "medium",
      official: "Sample C++ question 5",
      statement: [
        "A café keeps its daily sales in a `vector<int>`. Write four functions:",
        "- `AddSales()` adds an array of values to the vector.",
        "- `PrintSales()` prints all the values using an iterator, each followed by a space, then ends the line.",
        "- `CalAverage()` returns the average. Return 0 if the vector is empty.",
        "- `SortSales()` sorts the sales in ascending order.",
        "The vector may be empty. (The last test calls CalAverage() on an empty vector. It was added for this site.)",
      ],
      starter: c`#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

void AddSales(vector<int>& dailySales, const int sales[], int size) {
    // TO-DO
}

void PrintSales(const vector<int>& dailySales) {
    // TO-DO
}

double CalAverage(const vector<int>& dailySales) {
    // TO-DO
    return -1;
}

void SortSales(vector<int>& dailySales) {
    // TO-DO
}

int main() {
    vector<int> dailySales;
    int arr[] = {120, 80, 150, 90, 200};
    int size = sizeof(arr) / sizeof(arr[0]);
    AddSales(dailySales, arr, size);
    cout << "Before sorting:" << endl;
    PrintSales(dailySales);
    SortSales(dailySales);
    cout << "After sorting:" << endl;
    PrintSales(dailySales);
    cout << "Average sales: " << CalAverage(dailySales) << endl;

    vector<int> none;
    cout << "No sales: " << CalAverage(none) << endl;
    return 0;
}`,
      solution: c`#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

void AddSales(vector<int>& dailySales, const int sales[], int size) {
    for (int i = 0; i < size; i++)
        dailySales.push_back(sales[i]);
}

void PrintSales(const vector<int>& dailySales) {
    for (vector<int>::const_iterator it = dailySales.begin(); it != dailySales.end(); ++it)
        cout << *it << " ";
    cout << endl;
}

double CalAverage(const vector<int>& dailySales) {
    if (dailySales.empty())
        return 0;
    return accumulate(dailySales.begin(), dailySales.end(), 0.0) / dailySales.size();
}

void SortSales(vector<int>& dailySales) {
    sort(dailySales.begin(), dailySales.end());
}

int main() {
    vector<int> dailySales;
    int arr[] = {120, 80, 150, 90, 200};
    int size = sizeof(arr) / sizeof(arr[0]);
    AddSales(dailySales, arr, size);
    cout << "Before sorting:" << endl;
    PrintSales(dailySales);
    SortSales(dailySales);
    cout << "After sorting:" << endl;
    PrintSales(dailySales);
    cout << "Average sales: " << CalAverage(dailySales) << endl;

    vector<int> none;
    cout << "No sales: " << CalAverage(none) << endl;
    return 0;
}`,
      tests: [["", "Before sorting:\n120 80 150 90 200\nAfter sorting:\n80 90 120 150 200\nAverage sales: 128\nNo sales: 0"]],
      hints: ["accumulate() with 0.0 gives a double, so the division keeps its fraction.", "In PrintSales() the vector is const, so use const_iterator or auto."],
      rules: [{ re: /\.\s*c?begin\s*\(/, msg: "Traverse with an iterator in PrintSales()." }],
    },
    {
      slug: "remove-duplicates",
      title: "Sorted unique values",
      difficulty: "medium",
      statement: ["Write `uniqueSorted()`, which returns a new vector holding the distinct values of v in ascending order. The original vector must not change.", "For `3 1 3 2 1` print `1 2 3` and then `original size 5`."],
      starter: c`#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

vector<int> uniqueSorted(const vector<int>& v)
{
    // Write your code here
    return v;
}

int main()
{
    vector<int> v;
    int x;
    while (cin >> x)
        v.push_back(x);
    for (int n : uniqueSorted(v))
        cout << n << " ";
    cout << endl << "original size " << v.size() << endl;
    return 0;
}`,
      solution: c`#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

vector<int> uniqueSorted(const vector<int>& v)
{
    vector<int> copy = v, result;
    sort(copy.begin(), copy.end());
    for (int x : copy)
        if (result.empty() || result.back() != x)
            result.push_back(x);
    return result;
}

int main()
{
    vector<int> v;
    int x;
    while (cin >> x)
        v.push_back(x);
    for (int n : uniqueSorted(v))
        cout << n << " ";
    cout << endl << "original size " << v.size() << endl;
    return 0;
}`,
      tests: [["3 1 3 2 1", "1 2 3\noriginal size 5"], ["5 5 5", "5\noriginal size 3"], ["2 1", "1 2\noriginal size 2"]],
      hints: ["Copy the vector and sort the copy. Equal values are then next to each other.", "Add a value only if it differs from result.back(). Check empty() first."],
    },
  ],
};
