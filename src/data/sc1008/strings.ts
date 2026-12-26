import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

const readLine = (name: string) => c`fgets(${name}, 80, stdin);
    if ((p = strchr(${name}, '\n')) != NULL) *p = '\0';`;

export const strings: TopicContent = {
  know: [
    "Explain the role of the null character, and size a char array to fit it",
    "Read and print strings with scanf, fgets, printf and puts",
    "Use strlen, strcpy, strcat, strcmp and strchr, and explain what each returns",
    "Use isdigit, isalpha, toupper and similar character functions",
    "Write string functions yourself, without the string library",
    "Work with arrays of strings",
  ],
  steps: [
    {
      title: "Strings are char arrays",
      body: [
        "C has no built-in string type. A string is a `char` array that ends with the **null character** `'\\0'`. Every string function relies on finding it.",
        "- `char s[] = \"cat\";` makes an array of 4 characters: c, a, t and '\\0'.",
        "- To hold n characters, the array needs at least n + 1 elements.",
        "- 'A' is a character. \"A\" is a string of two characters: 'A' and '\\0'.",
        "`char s[] = \"cat\";` is an array you can change. `char *p = \"cat\";` points to a string constant, which you must not change.",
      ],
      example: {
        code: c`#include <stdio.h>
#include <string.h>

int main()
{
    char s[] = "cat";
    int i;

    printf("strlen = %d, sizeof = %d\n", (int)strlen(s), (int)sizeof(s));
    for (i = 0; i < 4; i++)
        printf("s[%d] = %d\n", i, s[i]);
    s[0] = 'h';
    printf("%s\n", s);
    return 0;
}`,
        tryThis: "Add s[1] = '\\0'; before the last printf(). Where does the string end now?",
      },
      task: {
        prompt: ["Write `length()`, which counts the characters in a string without calling strlen(). The null character is not counted."],
        starter: c`#include <stdio.h>

int length(char *s)
{
    /* Write your code here */
    return 0;
}

int main()
{
    char word[80];
    scanf("%s", word);
    printf("%d\n", length(word));
    return 0;
}`,
        solution: c`#include <stdio.h>

int length(char *s)
{
    int n = 0;
    while (s[n] != '\0')
        n++;
    return n;
}

int main()
{
    char word[80];
    scanf("%s", word);
    printf("%d\n", length(word));
    return 0;
}`,
        tests: [["hello", "5"], ["a", "1"], ["programming", "11"]],
        hints: ["Loop until s[i] is '\\0'."],
        rules: [{ re: /strlen/, not: true, msg: "Write the loop yourself instead of calling strlen()." }],
      },
    },
    {
      title: "Reading and printing strings",
      body: [
        "- `scanf(\"%s\", s)` reads one word and stops at a space. There is no &, because the array name is already an address.",
        "- `fgets(s, 80, stdin)` reads a whole line of up to 79 characters, spaces included. It **keeps the new line** if there is room.",
        "- `printf(\"%s\", s)` prints the string. `puts(s)` prints it and then moves to a new line.",
        "The usual way to remove the new line after fgets() is to find it with strchr() and replace it with '\\0'. NTU's own templates do this: `if (p = strchr(s, '\\n')) *p = '\\0';`",
        "`gets()` appears in older books, but it cannot limit how much it reads and has been removed from C. Use fgets().",
      ],
      example: {
        code: c`#include <stdio.h>
#include <string.h>

int main()
{
    char line[80], *p;

    fgets(line, 80, stdin);
    printf("[%s]\n", line);
    if (p = strchr(line, '\n'))
        *p = '\0';
    printf("[%s]\n", line);
    return 0;
}`,
        stdin: "Nanyang Tech Uni\n",
        tryThis: "Replace the fgets() line with scanf(\"%s\", line) and see how much is read.",
      },
      task: {
        prompt: ["Read a full line and print how many words it has. Words are separated by single spaces, and there are none at the start or end."],
        starter: c`#include <stdio.h>
#include <string.h>

int main()
{
    char line[80], *p;
    ${readLine("line")}
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>
#include <string.h>

int main()
{
    char line[80], *p;
    ${readLine("line")}
    int i, words = 1;
    for (i = 0; line[i] != '\0'; i++)
        if (line[i] == ' ')
            words++;
    printf("%d\n", words);
    return 0;
}`,
        tests: [["the quick brown fox", "4"], ["hello", "1"], ["a b", "2"]],
        hints: ["With single spaces, the number of words is the number of spaces plus 1."],
      },
    },
    {
      title: "Character functions",
      body: [
        "`#include <ctype.h>` provides tests and conversions for a single character:",
        "- `isalpha`, `isdigit`, `isupper`, `islower` and `isspace` return non-zero for true.",
        "- `toupper` and `tolower` **return** the converted character. They do not change the variable: write `ch = toupper(ch);`.",
        "Since characters are integers, you can also work with their codes: `ch - '0'` turns the digit character '7' into the number 7, and `ch >= 'a' && ch <= 'z'` tests for a lower-case letter.",
      ],
      example: {
        code: c`#include <stdio.h>
#include <ctype.h>

int main()
{
    char ch = 'g';

    toupper(ch);
    printf("%c\n", ch);
    ch = toupper(ch);
    printf("%c\n", ch);
    printf("%d\n", '7' - '0' + 1);
    return 0;
}`,
      },
      task: {
        prompt: ["Write `toUpperStr()`, which changes every letter in the string to upper case, and returns how many digits the string contains."],
        starter: c`#include <stdio.h>
#include <string.h>
#include <ctype.h>

int toUpperStr(char *s)
{
    /* Write your code here */
    return 0;
}

int main()
{
    char line[80], *p;
    ${readLine("line")}
    int digits = toUpperStr(line);
    printf("%s %d\n", line, digits);
    return 0;
}`,
        solution: c`#include <stdio.h>
#include <string.h>
#include <ctype.h>

int toUpperStr(char *s)
{
    int i, digits = 0;
    for (i = 0; s[i] != '\0'; i++) {
        if (isdigit(s[i]))
            digits++;
        s[i] = toupper(s[i]);
    }
    return digits;
}

int main()
{
    char line[80], *p;
    ${readLine("line")}
    int digits = toUpperStr(line);
    printf("%s %d\n", line, digits);
    return 0;
}`,
        tests: [["sc1008 rocks", "SC1008 ROCKS 4"], ["ABC", "ABC 0"], ["1a2b", "1A2B 2"]],
        hints: ["toupper() leaves digits and spaces unchanged, so you can apply it to every character.", "Store the result: s[i] = toupper(s[i]);"],
      },
    },
    {
      title: "String functions",
      body: [
        "Arrays cannot be assigned or compared with = and ==. Use `#include <string.h>`:",
        "- `strlen(s)` gives the length, not counting '\\0'.",
        "- `strcpy(dest, src)` copies src into dest.",
        "- `strcat(dest, src)` adds src to the end of dest.",
        "- `strcmp(a, b)` returns 0 if they are equal, a negative number if a comes first, and a positive number if b does.",
        "- `strchr(s, ch)` returns a pointer to the first ch in s, or NULL if there is none.",
        "`if (strcmp(a, b))` is true when the strings **differ**. Write `strcmp(a, b) == 0` to test for equality. And make sure dest is large enough: strcpy() and strcat() do not check.",
      ],
      example: {
        code: c`#include <stdio.h>
#include <string.h>

int main()
{
    char full[40];
    char first[] = "Ada", last[] = "Lovelace";

    strcpy(full, first);
    strcat(full, " ");
    strcat(full, last);
    printf("%s (%d)\n", full, (int)strlen(full));

    printf("%d\n", strcmp("apple", "apple") == 0);
    printf("%d\n", strcmp("apple", "banana") < 0);
    printf("%s\n", strchr(full, 'L'));
    return 0;
}`,
        tryThis: "Compare \"Zoo\" with \"apple\". Upper-case letters have smaller codes than lower-case ones.",
      },
      task: {
        prompt: ["Read two words and print them in alphabetical order, joined by a hyphen. For `pear apple` print `apple-pear`. If they are equal, print `same`."],
        starter: c`#include <stdio.h>
#include <string.h>

int main()
{
    char a[40], b[40], result[80];
    scanf("%s %s", a, b);
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>
#include <string.h>

int main()
{
    char a[40], b[40], result[80];
    scanf("%s %s", a, b);
    int order = strcmp(a, b);
    if (order == 0) {
        printf("same\n");
        return 0;
    }
    strcpy(result, order < 0 ? a : b);
    strcat(result, "-");
    strcat(result, order < 0 ? b : a);
    printf("%s\n", result);
    return 0;
}`,
        tests: [["pear apple", "apple-pear"], ["cat dog", "cat-dog"], ["hi hi", "same"], ["car care", "car-care"]],
        hints: ["Test the sign of strcmp(a, b), not whether it is 1 or -1."],
        rules: [{ re: /strcmp/, msg: "Compare the words with strcmp()." }],
      },
    },
    {
      title: "Writing string functions with pointers",
      body: [
        "Exam questions often ban the string library. The pattern is always the same: walk along the string until '\\0'.",
        "With a pointer, `*s` is the current character and `s++` moves on. `while (*s)` stops at the null character because its value is 0.",
        "When you build a string yourself, add the '\\0' at the end. Forgetting it is the most common bug: printing then runs on into whatever follows in memory.",
      ],
      example: {
        code: c`#include <stdio.h>

void copy(char *dest, char *src)
{
    while (*src != '\0') {
        *dest = *src;
        dest++;
        src++;
    }
    *dest = '\0';
}

int main()
{
    char a[10];
    copy(a, "pointer");
    printf("%s\n", a);
    return 0;
}`,
      },
      task: {
        prompt: ["Write `removeSpaces()`, which removes every space from a string in place."],
        starter: c`#include <stdio.h>
#include <string.h>

void removeSpaces(char *s)
{
    /* Write your code here */
}

int main()
{
    char line[80], *p;
    ${readLine("line")}
    removeSpaces(line);
    printf("[%s]\n", line);
    return 0;
}`,
        solution: c`#include <stdio.h>
#include <string.h>

void removeSpaces(char *s)
{
    int i, j = 0;
    for (i = 0; s[i] != '\0'; i++)
        if (s[i] != ' ')
            s[j++] = s[i];
    s[j] = '\0';
}

int main()
{
    char line[80], *p;
    ${readLine("line")}
    removeSpaces(line);
    printf("[%s]\n", line);
    return 0;
}`,
        tests: [["a b c", "[abc]"], ["hello", "[hello]"], ["  two  gaps ", "[twogaps]"]],
        hints: ["Use two indices: i reads every character and j marks where to write the next one you keep.", "End with s[j] = '\\0'."],
      },
    },
    {
      title: "Arrays of strings",
      body: [
        "There are two ways to hold several strings:",
        "- `char names[5][20];` is a 2-D array: 5 strings of up to 19 characters. You can read into it and change it.",
        "- `char *days[] = {\"Mon\", \"Tue\"};` is an array of pointers to string constants.",
        "In both cases `names[i]` is one string, so use it with %s, strcmp() and so on. `names[i][0]` is its first character.",
      ],
      example: {
        code: c`#include <stdio.h>

int main()
{
    char *days[] = {"Mon", "Tue", "Wed"};
    int i;

    for (i = 0; i < 3; i++)
        printf("%s starts with %c\n", days[i], days[i][0]);
    return 0;
}`,
      },
      task: {
        prompt: ["Read n and then n names (one word each). Print the name that comes first alphabetically."],
        starter: c`#include <stdio.h>
#include <string.h>

int main()
{
    char names[10][20];
    int n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%s", names[i]);
    /* Write your code here */

    return 0;
}`,
        solution: c`#include <stdio.h>
#include <string.h>

int main()
{
    char names[10][20];
    int n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++)
        scanf("%s", names[i]);
    int first = 0;
    for (i = 1; i < n; i++)
        if (strcmp(names[i], names[first]) < 0)
            first = i;
    printf("%s\n", names[first]);
    return 0;
}`,
        tests: [["3\nMay Ben Zoe", "Ben"], ["1\nAmy", "Amy"], ["4\nDan Dana Dale Dex", "Dale"]],
        hints: ["This is findMax() again, with strcmp() in place of >."],
      },
    },
  ],
  questions: [
    { kind: "output", code: c`char s[20] = "hello";
s[2] = '\0';
printf("%s %d", s, (int)strlen(s));`, answer: "he 2", why: "String functions stop at the first '\\0', which is now at index 2." },
    { kind: "output", code: c`char s[] = "NTU";
printf("%d %d", (int)strlen(s), (int)sizeof(s));`, answer: "3 4", why: "strlen() does not count the null character. sizeof counts the whole array, including it." },
    { kind: "output", code: c`char s[] = "abcdef";
char *p = s + 2;
printf("%s %c", p, *(p + 1));`, answer: "cdef d", why: "%s prints from the address it is given up to '\\0'. *(p + 1) is s[3]." },
    { kind: "output", code: c`char a[20] = "C";
strcat(a, "++");
printf("%s ", a);
strcpy(a + 1, "17");
printf("%s", a);`, answer: "C++ C17", why: "strcat() appends to give C++. strcpy(a + 1, ...) then overwrites from index 1 onwards, including the null character." },
    { kind: "output", code: c`char s[] = "a1b2";
int i, t = 0;
for (i = 0; s[i]; i++)
    if (isdigit(s[i]))
        t += s[i] - '0';
printf("%d", t);`, answer: "3", why: "s[i] - '0' turns each digit character into its value: 1 + 2." },
    { kind: "output", code: c`char *w[] = {"red", "green", "blue"};
printf("%s %c", w[1], w[2][1]);`, answer: "green l", why: "w[1] is the second string. w[2][1] is the second character of \"blue\"." },
    { kind: "output", code: c`char s[] = "Hi You";
int i;
for (i = 0; s[i] != '\0'; i++)
    if (isupper(s[i]))
        s[i] = tolower(s[i]);
    else
        s[i] = toupper(s[i]);
printf("%s", s);`, answer: "hI yOU", why: "The loop swaps the case of each letter. toupper() leaves the space unchanged." },
    { kind: "mcq", prompt: "What is the smallest array that can hold the string \"SC1008\"?", options: ["`char s[7]`", "`char s[6]`", "`char s[8]`", "`char s[5]`"], answer: 0, why: "It has 6 characters plus the null character." },
    { kind: "mcq", prompt: "Which condition tests that strings a and b have the same contents?", options: ["`strcmp(a, b) == 0`", "`a == b`", "`strcmp(a, b)`", "`strcmp(a, b) == 1`"], answer: 0, why: "strcmp() returns 0 for equal strings. a == b compares two addresses." },
    { kind: "mcq", prompt: "What happens with this code?", code: c`char s[10];
s = "hello";`, options: ["It does not compile", "s contains hello", "s contains only h", "It compiles, then crashes"], answer: 0, verify: "error", why: "An array cannot be assigned. Use strcpy(s, \"hello\")." },
    { kind: "mcq", prompt: "The user types `New York` for `scanf(\"%s\", city)`. What does city contain?", options: ["`New`", "`New York`", "`NewYork`", "`York`"], answer: 0, why: "%s stops at white space. Use fgets() for a whole line." },
    { kind: "mcq", prompt: "What does fgets() do that scanf(\"%s\") does not?", options: ["It reads spaces, keeps the new line if it fits, and limits the length", "It removes the new line automatically", "It converts digits to numbers", "It allocates memory for the string"], answer: 0, why: "This is why templates remove the '\\n' with strchr() after calling fgets()." },
  ],
  cards: [
    { front: "What marks the end of a C string?", back: "The null character '\\0', whose value is 0. The array needs one extra element for it." },
    { front: "strlen(\"cat\") versus sizeof on char s[] = \"cat\"", back: "strlen gives 3. sizeof gives 4, because it includes the '\\0'." },
    { front: "What does strcmp(a, b) return?", back: "0 if equal, a negative number if a comes before b, a positive number if a comes after b." },
    { front: "How do you copy a string?", back: "strcpy(dest, src). Assigning arrays with = does not compile." },
    { front: "How do you remove the new line left by fgets()?", back: "Find it with strchr() and overwrite it with '\\0'.", code: "if ((p = strchr(s, '\\n')) != NULL)\n    *p = '\\0';" },
    { front: "What does toupper(ch); do on its own?", back: "Nothing useful: it returns the upper-case letter. Write ch = toupper(ch);" },
    { front: "How do you turn the character '7' into the number 7?", back: "Subtract '0': '7' - '0' is 7." },
    { front: "What does strchr(s, ch) return?", back: "A pointer to the first ch in s, or NULL if it is not there." },
    { front: "char s[] = \"hi\"; versus char *p = \"hi\";", back: "s is an array you can modify. p points to a string constant that must not be modified." },
  ],
  problems: [
    {
      slug: "stringcmp",
      title: "stringcmp",
      difficulty: "medium",
      official: "Sample C question 3",
      statement: ["Write `stringcmp()`, which compares two strings and returns 1, 0 or -1 when s1 is greater than, equal to or less than s2. Do not use any string library function inside it.", "Compare character by character. At the first difference, the string with the larger character is the greater one."],
      starter: c`#include <stdio.h>
#include <string.h>
#define INIT_VALUE 999

int stringcmp(char *s1, char *s2);

int main()
{
    char source[80], target[80], *p;
    int result = INIT_VALUE;

    printf("Enter a source string: \n");
    fgets(source, 80, stdin);
    if (p = strchr(source, '\n')) *p = '\0';
    printf("Enter a target string: \n");
    fgets(target, 80, stdin);
    if (p = strchr(target, '\n')) *p = '\0';
    result = stringcmp(source, target);
    if (result == 1)
        printf("stringcmp(): greater than");
    else if (result == 0)
        printf("stringcmp(): equal");
    else if (result == -1)
        printf("stringcmp(): less than");
    else
        printf("stringcmp(): error");
    return 0;
}

int stringcmp(char *s1, char *s2)
{
    /* Write your code here */
    return 999;
}`,
      solution: c`#include <stdio.h>
#include <string.h>
#define INIT_VALUE 999

int stringcmp(char *s1, char *s2);

int main()
{
    char source[80], target[80], *p;
    int result = INIT_VALUE;

    printf("Enter a source string: \n");
    fgets(source, 80, stdin);
    if (p = strchr(source, '\n')) *p = '\0';
    printf("Enter a target string: \n");
    fgets(target, 80, stdin);
    if (p = strchr(target, '\n')) *p = '\0';
    result = stringcmp(source, target);
    if (result == 1)
        printf("stringcmp(): greater than");
    else if (result == 0)
        printf("stringcmp(): equal");
    else if (result == -1)
        printf("stringcmp(): less than");
    else
        printf("stringcmp(): error");
    return 0;
}

int stringcmp(char *s1, char *s2)
{
    while (*s1 != '\0' && *s1 == *s2) {
        s1++;
        s2++;
    }
    if (*s1 > *s2)
        return 1;
    if (*s1 < *s2)
        return -1;
    return 0;
}`,
      tests: [
        ["abc\nabc", "Enter a source string:\nEnter a target string:\nstringcmp(): equal"],
        ["abcdefg\nabcde123", "Enter a source string:\nEnter a target string:\nstringcmp(): greater than"],
        ["abc123\nabcdef", "Enter a source string:\nEnter a target string:\nstringcmp(): less than"],
        ["abcdef\nabcdefg", "Enter a source string:\nEnter a target string:\nstringcmp(): less than"],
        ["b\nabc", "Enter a source string:\nEnter a target string:\nstringcmp(): greater than"],
      ],
      hints: ["Move along both strings while the characters are equal and you have not reached the end.", "If one string is a prefix of the other, comparing '\\0' with a letter gives the right answer without a special case."],
      rules: [{ re: /\bstrn?cmp\s*\(|\bstrlen\s*\(|\bstrcoll\s*\(/, not: true, msg: "Do not use string library functions in stringcmp()." }],
    },
    {
      slug: "palindrome",
      title: "Palindrome",
      difficulty: "easy",
      statement: ["Write `isPalindrome()`, which returns 1 if a word reads the same forwards and backwards, and 0 otherwise.", "For `level` the program prints `yes`."],
      starter: c`#include <stdio.h>
#include <string.h>

int isPalindrome(char *s)
{
    /* Write your code here */
    return -1;
}

int main()
{
    char s[80];
    scanf("%s", s);
    int r = isPalindrome(s);
    printf("%s\n", r == 1 ? "yes" : r == 0 ? "no" : "?");
    return 0;
}`,
      solution: c`#include <stdio.h>
#include <string.h>

int isPalindrome(char *s)
{
    int i = 0, j = strlen(s) - 1;
    while (i < j)
        if (s[i++] != s[j--])
            return 0;
    return 1;
}

int main()
{
    char s[80];
    scanf("%s", s);
    int r = isPalindrome(s);
    printf("%s\n", r == 1 ? "yes" : r == 0 ? "no" : "?");
    return 0;
}`,
      tests: [["level", "yes"], ["noon", "yes"], ["x", "yes"], ["hello", "no"], ["ab", "no"]],
      hints: ["Compare the first and last characters, then move both inwards.", "The last character is at index strlen(s) - 1."],
    },
    {
      slug: "compress",
      title: "Run-length compression",
      difficulty: "medium",
      statement: ["Write `compress()`, which prints each character of a word followed by how many times it repeats in a row.", "For `aaabcc` print `a3b1c2`."],
      starter: c`#include <stdio.h>

void compress(char *s)
{
    /* Write your code here */
}

int main()
{
    char s[80];
    scanf("%s", s);
    compress(s);
    printf("\n");
    return 0;
}`,
      solution: c`#include <stdio.h>

void compress(char *s)
{
    int i = 0;
    while (s[i] != '\0') {
        int n = 1;
        while (s[i + n] == s[i])
            n++;
        printf("%c%d", s[i], n);
        i += n;
    }
}

int main()
{
    char s[80];
    scanf("%s", s);
    compress(s);
    printf("\n");
    return 0;
}`,
      tests: [["aaabcc", "a3b1c2"], ["x", "x1"], ["zzzzzzzzzzzz", "z12"], ["abab", "a1b1a1b1"]],
      hints: ["At each new character, count how many equal ones follow, then jump past them.", "Comparing with the '\\0' at the end stops the inner loop safely."],
    },
  ],
};
