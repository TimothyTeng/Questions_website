import { mcq, output, type TopicData } from "@/lib/sc1002/types";

export const vision: TopicData = {
  id: "vision",
  big: "To a computer, an image is a grid of numbers. The key idea of computer vision's deep learning era is to slide small pattern detectors over that grid, and to learn the detectors from data instead of designing them by hand.",
  sections: [
    {
      title: "Images are numbers",
      points: [
        { term: "Pixel", text: "One cell of the grid. In an 8-bit greyscale image it runs from 0 (black) to 255 (white)." },
        { term: "Channels", text: "A colour image stores three grids: red, green and blue. A 100 × 100 colour image is 100 × 100 × 3 = 30,000 numbers." },
        { term: "Image classification", text: "One label for the whole image.", eg: "“cat”" },
        { term: "Object detection", text: "A label and a box for each object.", eg: "two cats, and where they are" },
        { term: "Segmentation", text: "A label for every pixel.", eg: "which pixels are road" },
      ],
      cells: [
        {
          id: "cv-image",
          title: "Draw with numbers",
          intro: "A tiny greyscale image, shown with characters. Brighter pixels use denser characters.",
          code: `image = [
    [0,   0, 200,   0, 0],
    [0, 200, 255, 200, 0],
    [0,   0, 255,   0, 0],
    [0,   0, 255,   0, 0],
]

shades = " .:*#"
def show(img):
    for row in img:
        print("".join(shades[v * (len(shades) - 1) // 255] * 2 for v in row))

show(image)
print("size:", len(image), "x", len(image[0]))

print("inverted:")
show([[255 - v for v in row] for row in image])`,
          tryIt: ["Flip the arrow upside down with `image[::-1]`.", "Mirror each row with `row[::-1]`."],
        },
      ],
    },
    {
      title: "Convolution: sliding a pattern detector",
      points: [
        { term: "Filter (kernel)", text: "A small grid of weights, such as 3 × 3, that responds to one local pattern." },
        { term: "Convolution", text: "Place the filter over a patch, multiply matching cells, add them up, write down the result, then slide along." },
        { term: "Feature map", text: "The grid of results. Large values mark where the pattern was found." },
        { term: "Output size", text: "With no padding and a step of 1, an n × n image and a k × k filter give (n − k + 1) × (n − k + 1).", eg: "5 × 5 with a 3 × 3 filter gives 3 × 3" },
        { term: "Weight sharing", text: "The same filter is used everywhere, so a CNN needs far fewer weights than a fully connected layer and can find a pattern wherever it appears." },
      ],
      cells: [
        {
          id: "cv-conv",
          title: "Your turn: write a convolution",
          intro: "The image is dark on the left and bright on the right. This filter detects that change. Complete the inner sum.",
          code: `image = [
    [0, 0, 9, 9],
    [0, 0, 9, 9],
    [0, 0, 9, 9],
]
kernel = [
    [-1, 1],
    [-1, 1],
]

def convolve(img, ker):
    k = len(ker)
    out = []
    for r in range(len(img) - k + 1):
        row = []
        for c in range(len(img[0]) - k + 1):
            total = 0
            # TODO: add up img * ker over the k x k patch at (r, c)
            row.append(total)
        out.append(row)
    return out

for row in convolve(image, kernel):
    print(row)`,
          expected: `[0, 18, 0]
[0, 18, 0]`,
          hint: "Two more loops, `i` and `j` in `range(k)`: add `img[r + i][c + j] * ker[i][j]`.",
          solution: `image = [
    [0, 0, 9, 9],
    [0, 0, 9, 9],
    [0, 0, 9, 9],
]
kernel = [
    [-1, 1],
    [-1, 1],
]

def convolve(img, ker):
    k = len(ker)
    out = []
    for r in range(len(img) - k + 1):
        row = []
        for c in range(len(img[0]) - k + 1):
            total = 0
            for i in range(k):
                for j in range(k):
                    total += img[r + i][c + j] * ker[i][j]
            row.append(total)
        out.append(row)
    return out

for row in convolve(image, kernel):
    print(row)`,
        },
      ],
    },
    {
      title: "Building a CNN",
      points: [
        { term: "Convolutional neural network (CNN)", text: "A network whose main layers are convolutions. The filter weights are learned by backpropagation, not designed." },
        { term: "Pooling", text: "Shrinks a feature map by summarising small blocks. Max pooling keeps the largest value in each block, so small shifts matter less." },
        { term: "Typical flow", text: "Convolution → ReLU → pooling, repeated, then fully connected layers and softmax for the class." },
        { term: "Data augmentation", text: "Making extra training images by flipping, cropping or recolouring. The label must stay true.", eg: "flipping a cat is fine; flipping a “turn left” sign is not" },
      ],
      cells: [
        {
          id: "cv-pool",
          title: "Max pooling",
          intro: "Each 2 × 2 block becomes its largest value.",
          code: `fmap = [
    [1, 3, 0, 2],
    [4, 2, 1, 1],
    [0, 0, 5, 6],
    [1, 2, 7, 0],
]

def max_pool(grid, size=2):
    return [[max(grid[r + i][c + j] for i in range(size) for j in range(size))
             for c in range(0, len(grid[0]), size)]
            for r in range(0, len(grid), size)]

for row in max_pool(fmap):
    print(row)`,
          tryIt: ["Change it to average pooling.", "Move the 7 one cell up. Does the output change?"],
        },
      ],
    },
    {
      title: "The milestones",
      points: [
        { term: "ImageNet", text: "A large labelled image dataset. Its yearly challenge, ILSVRC, became the scoreboard for vision." },
        { term: "Top-5 error", text: "The share of images whose true label is not among the model's five best guesses." },
        { term: "AlexNet (2012)", text: "A CNN with five convolutional and three fully connected layers and about 60 million parameters. It won with a 15.3% top-5 error, more than 10 percentage points ahead of the runner-up." },
        { term: "ResNet (2015)", text: "Added skip connections, which let a block learn a change to its input rather than a whole new output. That made networks of up to 152 layers trainable. An ensemble reached 3.57% error and won ILSVRC 2015." },
        { term: "Vision Transformer (2020)", text: "Cut an image into patches, treat the patches as a sequence and apply a transformer directly. Vision and language now share an architecture." },
      ],
      table: [
        ["Year", "Model", "Main idea"],
        ["2012", "AlexNet", "Deep CNN trained on GPUs with ReLU and dropout"],
        ["2015", "ResNet", "Skip connections allow very deep networks"],
        ["2020", "Vision Transformer", "Image patches treated like words"],
      ],
      sources: ["alexnet", "resnet", "vit"],
      cells: [
        {
          id: "cv-skip",
          title: "Why skip connections help",
          intro: "A signal passes through 50 layers that each shrink it slightly. With a skip connection, the input is added back at each layer.",
          code: `def layer(x):
    return 0.01 * x      # a layer that has learned very little so far

plain = skip = 1.0
for _ in range(50):
    plain = layer(plain)
    skip = skip + layer(skip)

print(f"plain: {plain:.1e}")
print(f"skip:  {skip:.3f}")`,
          tryIt: ["Try 5 layers and 150 layers.", "The same thing happens to gradients going backwards. What would that do to learning in the early layers?"],
        },
      ],
    },
  ],
  cards: [
    { front: "The grid of results produced by sliding a filter over an image.", back: "Feature map", why: "High values show where the filter's pattern occurs." },
    { front: "A small grid of weights that detects a local pattern.", back: "Filter (kernel)", why: "In a CNN its values are learned." },
    { front: "Keeps the largest value in each block to shrink a feature map.", back: "Max pooling", why: "It reduces size and makes small shifts matter less." },
    { front: "The 2012 CNN that won ImageNet by a wide margin.", back: "AlexNet", why: "15.3% top-5 error, more than 10 points ahead of second place." },
    { front: "The 2015 network that used skip connections to reach 152 layers.", back: "ResNet", why: "Each block learns a change that is added to its input." },
    { front: "A transformer applied directly to a sequence of image patches.", back: "Vision Transformer (ViT)", why: "Patches play the role that tokens play in text." },
    { front: "Giving every pixel its own label.", back: "Segmentation", why: "Classification labels the whole image; detection draws boxes." },
    { front: "A label and a bounding box for each object in the picture.", back: "Object detection", why: "It answers both what and where." },
    { front: "Flipping and cropping training images to get more examples.", back: "Data augmentation", why: "It helps generalisation, provided the label stays correct." },
    { front: "Using the same filter at every position in the image.", back: "Weight sharing", why: "Fewer parameters, and a pattern can be found anywhere." },
  ],
  questions: [
    mcq("Images", "How many numbers store a 20 × 10 RGB image?", ["600", "200", "30", "2,000"], "20 × 10 pixels × 3 channels = 600."),
    mcq("Tasks", "A car must know exactly which pixels are road. Which task is this?", ["Segmentation", "Image classification", "Object detection", "Max pooling"], "Labelling every pixel is segmentation. Detection only gives boxes."),
    mcq("Convolution", "A 7 × 7 image is convolved with a 3 × 3 filter, no padding, step 1. What size is the output?", ["5 × 5", "4 × 4", "7 × 7", "3 × 3"], "n − k + 1 = 7 − 3 + 1 = 5."),
    mcq("Convolution", "The filter [[−1, 1], [−1, 1]] is applied to a patch where all pixels are equal. What is the result?", ["0", "1", "The pixel value", "Twice the pixel value"], "The negative and positive columns cancel. The filter only responds to a left-to-right change."),
    mcq("CNNs", "Who or what decides the numbers in a CNN's filters?", ["Training, through backpropagation", "The programmer, from known edge patterns", "The first image shown to the network", "The size of the pooling blocks"], "Learned filters are what separate CNNs from older hand-designed features."),
    mcq("CNNs", "Why does a convolutional layer need far fewer weights than a fully connected one on the same image?", ["The same small filter is reused at every position", "It ignores most pixels in the image", "It converts the image to greyscale first", "It stores its weights inside the pooling layer"], "This is weight sharing. Every pixel is still used."),
    mcq("Augmentation", "Which augmentation could make a label wrong?", ["Rotating a handwritten 6 by 180 degrees", "Slightly darkening a photo of a dog", "Cropping a little sky from a photo of a bus", "Mirroring a photo of a cat"], "A rotated 6 looks like a 9."),
    mcq("Milestones", "What does “15.3% top-5 error” mean for AlexNet?", ["For 15.3% of images the true label was not in its five best guesses", "It was wrong on 15.3% of its first guesses", "It was tested on only five classes and missed 15.3%", "Five of its layers had an error of 15.3%"], "Top-5 gives credit if any of the five best guesses is right."),
    mcq("Milestones", "What problem did ResNet's skip connections address?", ["Very deep networks were hard to train", "Colour images needed three channels", "Images were too large for any filter", "Labels in ImageNet were missing"], "Skip connections let signal and gradient pass through many layers."),
    mcq("Milestones", "What do the Vision Transformer and a text transformer have in common?", ["Both process a sequence: of image patches or of tokens", "Both rely on convolution followed by pooling", "Both must be given captions for their input", "Both classify into the same 1,000 classes"], "ViT treats patches the way a language model treats tokens."),
    output("Pooling", "What does this print?", `g = [[1, 5], [7, 2]]
print(max(max(row) for row in g))`, "7", "This is max pooling over one 2 × 2 block."),
    output("Convolution", "What does this print?", `row = [0, 0, 5, 5]
print([row[i + 1] - row[i] for i in range(3)])`, "[0, 5, 0]", "This is a one-dimensional edge detector. It is non-zero only where the value changes."),
  ],
};
