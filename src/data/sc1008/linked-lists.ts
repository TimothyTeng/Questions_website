import type { TopicContent } from "@/lib/sc1008/types";
const c = String.raw;

const NODE = c`typedef struct node {
    int item;
    struct node *next;
} ListNode;`;

const ADD_FRONT = c`void insertFront(ListNode **head, int item)
{
    ListNode *n = malloc(sizeof(ListNode));
    n->item = item;
    n->next = *head;
    *head = n;
}`;

const PRINT = c`void printList(ListNode *head)
{
    while (head != NULL) {
        printf("%d ", head->item);
        head = head->next;
    }
    printf("\n");
}`;

// Reads n numbers and builds the list in the same order.
const READ = c`ListNode *readList()
{
    ListNode *head = NULL, *tail = NULL;
    int n, i;
    scanf("%d", &n);
    for (i = 0; i < n; i++) {
        ListNode *t = malloc(sizeof(ListNode));
        scanf("%d", &t->item);
        t->next = NULL;
        if (head == NULL) head = t;
        else tail->next = t;
        tail = t;
    }
    return head;
}`;

const HEAD = c`#include <stdio.h>
#include <stdlib.h>

${NODE}`;

export const linkedLists: TopicContent = {
  know: [
    "Compare static and dynamic memory allocation",
    "Allocate with malloc(), check for NULL, and release with free()",
    "Define a node structure and explain head and NULL",
    "Traverse a list to print, count, total and search",
    "Insert and delete at the front, middle and end without losing nodes",
    "Explain why changing head needs a pointer to a pointer",
  ],
  steps: [
    {
      title: "Dynamic memory",
      body: [
        "With `int ar[100];` the size is fixed when you write the program, and the array disappears when its function ends. That is static allocation: simple, but you must guess the size in advance.",
        "**Dynamic allocation** asks for memory while the program runs. From `<stdlib.h>`:",
        "- `malloc(bytes)` returns the address of a new block, or NULL if there is no memory. The contents start as garbage.",
        "- `sizeof(int)` gives the size of a type, so `malloc(n * sizeof(int))` makes room for n ints.",
        "- `free(p)` gives the block back. Afterwards p still holds the old address, so do not use it. Setting `p = NULL` makes mistakes easier to spot.",
        "Memory from malloc() lasts until you free it, even after the function returns. Forgetting to free it is a **memory leak**.",
      ],
      example: {
        code: c`#include <stdio.h>
#include <stdlib.h>

int main()
{
    int n = 5, i;
    int *ar = malloc(n * sizeof(int));

    if (ar == NULL)
        return 1;
    for (i = 0; i < n; i++)
        ar[i] = i * i;
    for (i = 0; i < n; i++)
        printf("%d ", ar[i]);
    free(ar);
    ar = NULL;
    return 0;
}`,
        tryThis: "Change n to 12. Nothing else in the program needs to change.",
      },
      task: {
        prompt: ["Write `makeRange()`, which allocates an array of n ints holding 1 to n and returns it. main() frees it."],
        starter: c`#include <stdio.h>
#include <stdlib.h>

int *makeRange(int n)
{
    /* Write your code here */
    return NULL;
}

int main()
{
    int n, i;
    scanf("%d", &n);
    int *ar = makeRange(n);
    if (ar == NULL)
        return 0;
    for (i = 0; i < n; i++)
        printf("%d ", ar[i]);
    free(ar);
    return 0;
}`,
        solution: c`#include <stdio.h>
#include <stdlib.h>

int *makeRange(int n)
{
    int i;
    int *ar = malloc(n * sizeof(int));
    if (ar == NULL)
        return NULL;
    for (i = 0; i < n; i++)
        ar[i] = i + 1;
    return ar;
}

int main()
{
    int n, i;
    scanf("%d", &n);
    int *ar = makeRange(n);
    if (ar == NULL)
        return 0;
    for (i = 0; i < n; i++)
        printf("%d ", ar[i]);
    free(ar);
    return 0;
}`,
        tests: [["5", "1 2 3 4 5"], ["1", "1"], ["12", "1 2 3 4 5 6 7 8 9 10 11 12"]],
        hints: ["Do not return a local array: it no longer exists after the function returns.", "malloc(n * sizeof(int))"],
        rules: [{ re: /malloc|calloc/, msg: "Allocate the array with malloc()." }],
      },
    },
    {
      title: "Nodes and links",
      body: [
        "A linked list stores each value in its own **node**, along with a pointer to the next node. The nodes can be anywhere in memory.",
        "- `head` points to the first node. If head is NULL, the list is empty.",
        "- The last node's `next` is NULL, which marks the end.",
        "The structure needs a tag (`struct node`) because it refers to itself before the typedef name exists.",
        "Compared with an array, a list grows easily and inserts without shifting elements. The price is that there is no `list[i]`: to reach node i you must walk from the head.",
      ],
      example: {
        code: c`${HEAD}

int main()
{
    ListNode *a = malloc(sizeof(ListNode));
    ListNode *b = malloc(sizeof(ListNode));

    a->item = 10;
    a->next = b;
    b->item = 20;
    b->next = NULL;

    ListNode *head = a;
    printf("%d %d\n", head->item, head->next->item);
    printf("end? %d\n", head->next->next == NULL);
    free(a);
    free(b);
    return 0;
}`,
        tryThis: "Add a third node holding 30 between a and b.",
      },
    },
    {
      title: "Traversing a list",
      body: [
        "To visit every node, start at head and follow next until NULL:",
        "`while (cur != NULL) { ... cur = cur->next; }`",
        "- `while (cur != NULL)` visits every node.",
        "- `while (cur->next != NULL)` stops **on** the last node, which is what you need to add at the end. It crashes on an empty list, so check for that first.",
        "Move a separate pointer, `cur`, and leave head alone. If you lose head, you lose the list.",
      ],
      example: {
        code: c`${HEAD}

${ADD_FRONT}

${PRINT}

int main()
{
    ListNode *head = NULL;
    insertFront(&head, 3);
    insertFront(&head, 2);
    insertFront(&head, 1);
    printList(head);
    printf("head is still at %d\n", head->item);
    return 0;
}`,
        tryThis: "printList() moves its own head to NULL. Why is the head in main() unaffected?",
      },
      task: {
        prompt: ["Write `countItem()`, which returns how many nodes hold a given value."],
        starter: c`${HEAD}

${READ}

int countItem(ListNode *head, int item)
{
    /* Write your code here */
    return -1;
}

int main()
{
    ListNode *head = readList();
    int item;
    scanf("%d", &item);
    printf("%d\n", countItem(head, item));
    return 0;
}`,
        solution: c`${HEAD}

${READ}

int countItem(ListNode *head, int item)
{
    int n = 0;
    ListNode *cur = head;
    while (cur != NULL) {
        if (cur->item == item)
            n++;
        cur = cur->next;
    }
    return n;
}

int main()
{
    ListNode *head = readList();
    int item;
    scanf("%d", &item);
    printf("%d\n", countItem(head, item));
    return 0;
}`,
        tests: [["5\n1 2 1 3 1\n1", "3"], ["3\n4 5 6\n9", "0"], ["0\n7", "0"]],
        hints: ["cur = cur->next goes at the end of the loop, outside the if."],
      },
    },
    {
      title: "Inserting at the front",
      body: [
        "Three steps, and the order matters:",
        "- 1. Create the node and store the item.",
        "- 2. Point the new node at the current first node: `n->next = *head;`",
        "- 3. Move head to the new node: `*head = n;`",
        "If you do step 3 first, you lose the address of the old first node, and the rest of the list with it.",
        "The function has to change the caller's `head`, which is itself a pointer. As with any variable, you pass its address, so the parameter is `ListNode **head` and the call is `insertFront(&head, 5)`.",
      ],
      example: {
        code: c`${HEAD}

void wrongInsert(ListNode *head, int item)
{
    ListNode *n = malloc(sizeof(ListNode));
    n->item = item;
    n->next = head;
    head = n;                 /* changes the local copy only */
}

int main()
{
    ListNode *head = NULL;
    wrongInsert(head, 5);
    printf("%s\n", head == NULL ? "still empty" : "inserted");
    return 0;
}`,
        tryThis: "Fix it with ListNode **head. Three lines need to change, plus the call.",
      },
      task: {
        prompt: ["Write `insertFront()`. The program inserts the numbers one at a time, so the list comes out in reverse."],
        starter: c`${HEAD}

void insertFront(ListNode **head, int item)
{
    /* Write your code here */
}

${PRINT}

int main()
{
    ListNode *head = NULL;
    int n, i, item;
    scanf("%d", &n);
    for (i = 0; i < n; i++) {
        scanf("%d", &item);
        insertFront(&head, item);
    }
    printList(head);
    return 0;
}`,
        solution: c`${HEAD}

${ADD_FRONT}

${PRINT}

int main()
{
    ListNode *head = NULL;
    int n, i, item;
    scanf("%d", &n);
    for (i = 0; i < n; i++) {
        scanf("%d", &item);
        insertFront(&head, item);
    }
    printList(head);
    return 0;
}`,
        tests: [["3\n1 2 3", "3 2 1"], ["1\n8", "8"], ["5\n5 4 3 2 1", "1 2 3 4 5"]],
        hints: ["*head is the caller's head pointer.", "Set n->next before you change *head."],
      },
    },
    {
      title: "Inserting at the end or in the middle",
      body: [
        "To insert after a node `prev`, link the new node to what follows, then link prev to the new node:",
        "`n->next = prev->next;  prev->next = n;`",
        "To add at the end, walk to the last node and attach the new one there. If the list is empty there is no last node, so the new node becomes the head. That special case is what people most often forget.",
      ],
      example: {
        code: c`${HEAD}

${ADD_FRONT}

${PRINT}

int main()
{
    ListNode *head = NULL;
    insertFront(&head, 30);
    insertFront(&head, 10);

    ListNode *n = malloc(sizeof(ListNode));
    n->item = 20;
    n->next = head->next;     /* 20 -> 30 */
    head->next = n;           /* 10 -> 20 */
    printList(head);
    return 0;
}`,
      },
      task: {
        prompt: ["Write `insertEnd()`, which adds a node at the end of the list. It must work when the list is empty."],
        starter: c`${HEAD}

void insertEnd(ListNode **head, int item)
{
    /* Write your code here */
}

${PRINT}

int main()
{
    ListNode *head = NULL;
    int n, i, item;
    scanf("%d", &n);
    for (i = 0; i < n; i++) {
        scanf("%d", &item);
        insertEnd(&head, item);
    }
    printList(head);
    return 0;
}`,
        solution: c`${HEAD}

void insertEnd(ListNode **head, int item)
{
    ListNode *cur;
    ListNode *n = malloc(sizeof(ListNode));
    n->item = item;
    n->next = NULL;
    if (*head == NULL) {
        *head = n;
        return;
    }
    cur = *head;
    while (cur->next != NULL)
        cur = cur->next;
    cur->next = n;
}

${PRINT}

int main()
{
    ListNode *head = NULL;
    int n, i, item;
    scanf("%d", &n);
    for (i = 0; i < n; i++) {
        scanf("%d", &item);
        insertEnd(&head, item);
    }
    printList(head);
    return 0;
}`,
        tests: [["3\n1 2 3", "1 2 3"], ["1\n8", "8"], ["4\n9 9 1 2", "9 9 1 2"]],
        hints: ["The new node is the last one, so its next is NULL.", "Handle *head == NULL first.", "Then stop at the node whose next is NULL."],
      },
    },
    {
      title: "Deleting a node",
      body: [
        "To delete a node, make the node before it skip over it, then free it. You need a pointer to the previous node because the links only go forwards.",
        "- Middle or end: `temp = prev->next;  prev->next = temp->next;  free(temp);`",
        "- First node: there is no previous node, so move the head: `*head = temp->next;`",
        "Save the node's address in `temp` before you change any links, and read `temp->next` before you free it.",
        "To delete the whole list, repeat the first-node case until head is NULL.",
      ],
      example: {
        code: c`${HEAD}

${ADD_FRONT}

void deleteAll(ListNode **head)
{
    while (*head != NULL) {
        ListNode *temp = *head;
        *head = temp->next;
        free(temp);
    }
}

int main()
{
    ListNode *head = NULL;
    insertFront(&head, 2);
    insertFront(&head, 1);
    deleteAll(&head);
    printf("%s\n", head == NULL ? "empty" : "not empty");
    return 0;
}`,
      },
      task: {
        prompt: ["Write `deleteItem()`, which removes the **first** node that holds a given value. If there is none, leave the list unchanged."],
        starter: c`${HEAD}

${READ}

${PRINT}

void deleteItem(ListNode **head, int item)
{
    /* Write your code here */
}

int main()
{
    ListNode *head = readList();
    int item;
    scanf("%d", &item);
    deleteItem(&head, item);
    printf("list: ");
    printList(head);
    return 0;
}`,
        solution: c`${HEAD}

${READ}

${PRINT}

void deleteItem(ListNode **head, int item)
{
    ListNode *cur = *head, *prev = NULL;
    while (cur != NULL && cur->item != item) {
        prev = cur;
        cur = cur->next;
    }
    if (cur == NULL)
        return;
    if (prev == NULL)
        *head = cur->next;
    else
        prev->next = cur->next;
    free(cur);
}

int main()
{
    ListNode *head = readList();
    int item;
    scanf("%d", &item);
    deleteItem(&head, item);
    printf("list: ");
    printList(head);
    return 0;
}`,
        tests: [["4\n1 2 3 2\n2", "list: 1 3 2"], ["3\n7 8 9\n7", "list: 8 9"], ["3\n7 8 9\n9", "list: 7 8"], ["2\n1 2\n5", "list: 1 2"], ["1\n4\n4", "list:"], ["0\n4", "list:"]],
        hints: ["Walk with two pointers: cur, and prev one step behind.", "In the loop condition, test cur != NULL before cur->item.", "If prev is still NULL, the node to delete is the head."],
      },
    },
  ],
  questions: [
    { kind: "output", code: c`typedef struct node { int item; struct node *next; } Node;
int main() {
    Node c = {3, NULL}, b = {2, &c}, a = {1, &b};
    Node *p = &a;
    p = p->next;
    p->next->item = 9;
    printf("%d %d", p->item, c.item);
    return 0;
}`, answer: "2 9", why: "p moves to b, and p->next is c, so c.item becomes 9." },
    { kind: "output", code: c`typedef struct node { int item; struct node *next; } Node;
int main() {
    Node c = {3, NULL}, b = {2, &c}, a = {1, &b};
    Node *p;
    int s = 0;
    for (p = &a; p->next != NULL; p = p->next)
        s += p->item;
    printf("%d", s);
    return 0;
}`, answer: "3", why: "The loop stops on the last node without adding it: 1 + 2." },
    { kind: "output", code: c`typedef struct node { int item; struct node *next; } Node;
int main() {
    Node c = {3, NULL}, b = {2, &c}, a = {1, &b};
    Node *p;
    a.next = b.next;
    for (p = &a; p != NULL; p = p->next)
        printf("%d ", p->item);
    return 0;
}`, answer: "1 3", why: "a now links straight to c, so b is no longer in the list." },
    { kind: "output", code: c`typedef struct node { int item; struct node *next; } Node;
void f(Node *h) {
    h->item = 7;
    h = h->next;
}
int main() {
    Node b = {2, NULL}, a = {1, &b};
    Node *head = &a;
    f(head);
    printf("%d", head->item);
    return 0;
}`, answer: "7", why: "f() can change the node through the pointer, but moving h changes only its own copy. head still points to a." },
    { kind: "mcq", prompt: "`n` is a new node. Which order correctly inserts it at the front of the list?", options: ["`n->next = head; head = n;`", "`head = n; n->next = head;`", "`head->next = n; n = head;`", "`n->next = head->next; head = n;`"], answer: 0, why: "Link to the old first node before moving head. If head = n runs first, n->next = head makes the node point to itself." },
    { kind: "mcq", prompt: "Why does insertFront() take a `ListNode **head`?", options: ["It has to change the caller's head pointer", "The list is two-dimensional", "malloc() returns a double pointer", "It lets the function change the items"], answer: 0, why: "C passes by value, so changing a pointer in the caller needs the address of that pointer." },
    { kind: "mcq", prompt: "What is wrong with this way of deleting every node?", code: c`while (head != NULL) {
    free(head);
    head = head->next;
}`, options: ["It reads head->next after the node has been freed", "It never frees the last node", "It should test head->next != NULL", "free() needs &head"], answer: 0, why: "Save the next address, or move head on, before you free the node." },
    { kind: "mcq", prompt: "Which allocates space for an array of n doubles?", options: ["`malloc(n * sizeof(double))`", "`malloc(n)`", "`malloc(sizeof(double[]))`", "`malloc(double, n)`"], answer: 0, why: "malloc() takes a number of bytes." },
    { kind: "mcq", prompt: "What does an array do better than a linked list?", options: ["Reach element i directly", "Grow while the program is running", "Insert at the front without moving elements", "Store elements in separate places in memory"], answer: 0, why: "ar[i] is a direct calculation. A list has to be walked from the head." },
    { kind: "mcq", prompt: "What is a memory leak?", options: ["Memory from malloc() that is never freed", "Reading past the end of an array", "Using a pointer after free()", "A pointer that has not been initialised"], answer: 0, why: "The program can no longer use the block, or no longer needs it, and it is never given back." },
  ],
  cards: [
    { front: "Static versus dynamic allocation", back: "Static: size fixed in the source, released automatically. Dynamic: requested with malloc() while running, and kept until you free() it." },
    { front: "What does malloc() return?", back: "The address of a block of the requested number of bytes, or NULL if it fails. The contents are garbage." },
    { front: "Define a list node in C", back: "The structure needs a tag so it can refer to itself.", code: "typedef struct node {\n    int item;\n    struct node *next;\n} ListNode;" },
    { front: "How do you know a list is empty? And where it ends?", back: "It is empty when head == NULL. The last node has next == NULL." },
    { front: "Standard traversal loop", back: "Use a separate pointer so that head is not lost.", code: "cur = head;\nwhile (cur != NULL) {\n    /* use cur->item */\n    cur = cur->next;\n}" },
    { front: "Insert node n after prev", back: "n->next = prev->next; and then prev->next = n;" },
    { front: "Delete the node after prev", back: "Save it, skip it, free it.", code: "temp = prev->next;\nprev->next = temp->next;\nfree(temp);" },
    { front: "When does a list function need ListNode **head?", back: "When it might change head itself, such as inserting or deleting at the front." },
    { front: "Array versus linked list", back: "An array gives direct access by index. A linked list grows easily and inserts without shifting, but must be walked from the head." },
  ],
  problems: [
    {
      slug: "insert-sorted",
      title: "Insert into a sorted list",
      difficulty: "medium",
      statement: ["Write `insertSorted()`, which inserts a value into a list that is already in ascending order and keeps it sorted.", "The program starts with an empty list and inserts n numbers."],
      starter: c`${HEAD}

void insertSorted(ListNode **head, int item)
{
    /* Write your code here */
}

${PRINT}

int main()
{
    ListNode *head = NULL;
    int n, i, item;
    scanf("%d", &n);
    for (i = 0; i < n; i++) {
        scanf("%d", &item);
        insertSorted(&head, item);
    }
    printList(head);
    return 0;
}`,
      solution: c`${HEAD}

void insertSorted(ListNode **head, int item)
{
    ListNode *cur;
    ListNode *n = malloc(sizeof(ListNode));
    n->item = item;
    if (*head == NULL || (*head)->item >= item) {
        n->next = *head;
        *head = n;
        return;
    }
    cur = *head;
    while (cur->next != NULL && cur->next->item < item)
        cur = cur->next;
    n->next = cur->next;
    cur->next = n;
}

${PRINT}

int main()
{
    ListNode *head = NULL;
    int n, i, item;
    scanf("%d", &n);
    for (i = 0; i < n; i++) {
        scanf("%d", &item);
        insertSorted(&head, item);
    }
    printList(head);
    return 0;
}`,
      tests: [["5\n3 1 4 1 5", "1 1 3 4 5"], ["1\n2", "2"], ["4\n4 3 2 1", "1 2 3 4"], ["3\n1 2 3", "1 2 3"]],
      hints: ["Treat two cases as an insertion at the front: an empty list, and an item no larger than the first.", "Otherwise stop at the last node whose value is smaller than item. Look ahead with cur->next->item.", "Because -> binds more tightly than *, write (*head)->item."],
    },
    {
      slug: "reverse-list",
      title: "Reverse a linked list",
      difficulty: "medium",
      statement: ["Write `reverseList()`, which reverses a list by changing its links. Do not create new nodes or copy values.", "The input is n followed by n numbers."],
      starter: c`${HEAD}

${READ}

${PRINT}

void reverseList(ListNode **head)
{
    /* Write your code here */
}

int main()
{
    ListNode *head = readList();
    reverseList(&head);
    printf("list: ");
    printList(head);
    return 0;
}`,
      solution: c`${HEAD}

${READ}

${PRINT}

void reverseList(ListNode **head)
{
    ListNode *prev = NULL, *cur = *head, *next;
    while (cur != NULL) {
        next = cur->next;
        cur->next = prev;
        prev = cur;
        cur = next;
    }
    *head = prev;
}

int main()
{
    ListNode *head = readList();
    reverseList(&head);
    printf("list: ");
    printList(head);
    return 0;
}`,
      tests: [["4\n1 2 3 4", "list: 4 3 2 1"], ["1\n6", "list: 6"], ["0", "list:"], ["2\n5 9", "list: 9 5"]],
      hints: ["Walk with three pointers: prev, cur and next.", "Save cur->next before you overwrite it with prev.", "At the end, prev is the new head."],
    },
  ],
};
