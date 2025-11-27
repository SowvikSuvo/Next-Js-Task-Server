const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const app = express();
const port = process.env.PORT || 5000;

// middelware
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.6shlkl1.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
let client;
let productCollection;

// Global connection reuse for Vercel
async function connectDB() {
  if (!client) {
    client = new MongoClient(uri, {
      serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
      },
    });

    await client.connect();
    console.log("MongoDB Connected");
    productCollection = client.db("product-DB").collection("products");
  }
  return productCollection;
}

// Health check / ping
app.get("/ping", async (req, res) => {
  try {
    const collection = await connectDB();
    await collection.findOne({}); // simple query to wake MongoDB
    res.status(200).send({ status: "alive", time: new Date() });
  } catch (err) {
    res.status(500).send({ status: "error", message: err.message });
  }
});

app.get("/", (req, res) => {
  res.send("Server is running on vercel...");
});

app.post("/products", async (req, res) => {
  try {
    const productCollection = await connectDB();
    const newProduct = req.body;
    const result = await productCollection.insertOne(newProduct);
    res.send(result);
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: "Failed to add product" });
  }
});

//  get api
app.get("/allProducts", async (req, res) => {
  try {
    const productCollection = await connectDB(); // use the function here
    const result = await productCollection.find().toArray();
    res.send(result);
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: "Failed to fetch products" });
  }
});

// Get single product by ID
app.get("/products/:id", async (req, res) => {
  try {
    const productCollection = await connectDB();
    const id = req.params.id;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ success: false, message: "Invalid ID" });
    }

    const product = await productCollection.findOne({ _id: new ObjectId(id) });

    if (!product) {
      return res
        .status(404)
        .send({ success: false, message: "Product not found" });
    }

    res.send(product);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .send({ success: false, message: "Failed to fetch product" });
  }
});

// Get products created by a specific user
app.get("/myProducts", async (req, res) => {
  try {
    const productCollection = await connectDB();
    const userEmail = req.query.email;

    if (!userEmail) {
      return res.status(400).send({ message: "Email is required" });
    }

    const query = { email: userEmail };
    const result = await productCollection.find(query).toArray();
    res.send(result);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: "Failed to get user's products" });
  }
});

// DELETE a product by ID
app.delete("/myProducts/:id", async (req, res) => {
  try {
    const productCollection = await connectDB();
    const id = req.params.id;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ success: false, message: "Invalid ID" });
    }

    const result = await productCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 1) {
      res
        .status(200)
        .send({ success: true, message: "Product deleted successfully" });
    } else {
      res.status(404).send({ success: false, message: "Product not found" });
    }
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .send({ success: false, message: "Failed to delete product" });
  }
});

// Send a ping to confirm a successful connection
// await client.db("admin").command({ ping: 1 });
// console.log(
//   "Pinged your deployment. You successfully connected to MongoDB!"
// );
//   } finally {
//     // Ensures that the client will close when you finish/error
//     // await client.close();
//   }
// }
// run().catch(console.dir);

// app.listen(port, () => {
//   console.log(` Server is listening on port ${port}`);
// });

module.exports = app;
