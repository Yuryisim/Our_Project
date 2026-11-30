'use strict';
const express = require("express");
const session = require("express-session");

const database = require("./database");
const { TagParser } = require("./tagParser");
const session = require("express-session");

const database = require("./database");
const { TagParser } = require("./tagParser");

const app = express();
const tagParser = new TagParser();
const tagParser = new TagParser();
const PORT = 3000;

app.use(express.json());

const path = require("path");
app.use(express.static(path.join(__dirname, "public")));

app.use(express.urlencoded({extended: true}));

app.use(session({
    name: "connect.sid",
    secret: process.env.SESSION_SECRET || "25yuqw674008er!%",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite:"lax",
        maxAge: 1000*60*60
    }
}));

app.use((req, res, next) => {
    console.log("Запрос:", req.method, req.url);
    console.log("User ID в сессии:", req.session?.user?.user_id);
    next();
});

async function isAuthenticated(req, res, next)
{
    console.log("Запрос:", req.method, req.originalUrl);
    console.log("ID при проверке:", req.sessionID);
    console.log("User ID:", req.session?.user_id);

    if(req.session && req.session.user){
        console.log("Go next");
        return next();
    }

    return res.status(401).json({error: "You are not authorized"});
}

function isValidName (name)
{
    return typeof name == "string" && name.trim().length > 0 && name.length <=200;
    return typeof name == "string" && name.trim().length > 0 && name.length <=200;
}

app.post("/api/register",  async (req,res) => {
    try
app.post("/api/register",  async (req,res) => {
    try
    {
        const { username, password } = req.body;
        if (!username || !password){
            return res.status(400).json({error: "Username and password are required"});
        }

        const user_id = await database.SignUp(username, password);

        const user = {
            user_id: user_id
        }

        req.session.user = user;
        
        req.session.save((err) => {
            if(err){
                console.error(err);
                return res.status(500).json({error: "Session save failed"});
            }
            res.status(201).json({
                message: "Registration successful",
                user: user
            });
        });
        const { username, password } = req.body;
        if (!username || !password){
            return res.status(400).json({error: "Username and password are required"});
        }

        const user_id = await database.SignUp(username, password);

        const user = {
            user_id: user_id
        }

        req.session.user = user;
        
        req.session.save((err) => {
            if(err){
                console.error(err);
                return res.status(500).json({error: "Session save failed"});
            }
            res.status(201).json({
                message: "Registration successful",
                user: user
            });
        });
    }
    catch(error)
    catch(error)
    {
        console.error(error);
        res.status(500).json({error: "Registration failed"});
        res.status(500).json({error: "Registration failed"});
    }
});

app.post("/api/login", async (req, res) => {
    try
    {
        const { username, password } = req.body;
        if (!username || !password){
            return res.status(400).json({error: "Username and password are required"});
        }

        const user_id = await database.Verification(username, password);

        if (!user_id){
            return res.status(401).json({error: "incorrect username or password"});
        }

        const user = {
            user_id: user_id
        }

        req.session.user = user;
        req.session.save((err) => {
            if(err){
                console.error("Ошибка соханения сессии", err);
                return res.status(500).json({error: "Session save failed"});
            }

            console.log("Сессия сохранена:", req.session);

            return res.status(200).json({
                message: "Login successful",
                user: user
            });
        });
      
    }
     catch(error)
    {
        console.error(error);
        res.status(500).json({error: "Login failed"});
    }
});

app.post("/api/logout", async (req, res) =>{
    req.session.destroy((error) => {
        if (error){
            console.error(error);
            return res.status(500).json({error: "Cannot logout"});
        }

        res.clearCookie("connect.sid");
        return res.status(200).json({message: "Logout successful"});
    });
});

app.delete("/api/account", isAuthenticated, async (req, res) => {
    try {
        const user_id = req.session.user.user_id;

        await database.UserDelete(user_id);

        req.session.destroy((error) => {
            if (error) {
                console.error(error);
                return res.status(500).json({
                    error: "Account deleted, but session could not be destroyed"
                });
            }

            res.clearCookie("connect.sid");

            return res.status(200).json({
                message: "Account deleted successfully"
            });
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Cannot delete account"
        });
    }
});

app.get("/api/tags", isAuthenticated, async (req, res) => { // получение всех уникальных тегов
    try {
        const user_id = Number(req.session.user.user_id);

        if (!Number.isInteger(user_id) || user_id <= 0) {
            return res.status(400).json({ error: "Incorrect user ID" });
        }

        const tags = await database.GetTags(user_id);

        res.json(tags);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: "Cannot get tags" });
    }
});

app.get("/api/search", isAuthenticated, async (req, res) => {
    try {
        const user_id = Number(req.session.user.user_id);
        const query = req.query.q || "";
        const sort = req.query.sort || "updated_desc";

        let tags = [];

        if (req.query.tags) {
            tags = Array.isArray(req.query.tags) ? req.query.tags : [req.query.tags];
        }

        if (!Number.isInteger(user_id) || user_id <= 0) {
            return res.status(400).json({ error: "Incorrect user ID" });
        }

        if (typeof query !== "string" ||
            typeof sort !== "string" ||
            !tags.every(tag => typeof tag === "string")) {
            return res.status(400).json({ error: "Incorrect search parameters" });
        }

        const notes = await database.SearchNotes(
            user_id,
            query,
            tags,
            sort
        );

        res.json(notes);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: "Search failed" });
    }
});

app.post("/api/docs", isAuthenticated, async (req, res) => // POST - Create - создание документа
{
    console.log("Обработчик запущен");
    try
    {
        const { title, content } = req.body;
        const user_id  =  req.session.user.user_id;

        if(!isValidName(title)){
            return res.status(400).json({error: 'Incorrected file name' });
        }
        const tags = tagParser.ParseMarkdown(content || "");
        
        const note = await database.SaveNote(user_id, title, content, tags);

        return res.status(201).json(note);
app.post("/api/login", async (req, res) => {
    try
    {
        const { username, password } = req.body;
        if (!username || !password){
            return res.status(400).json({error: "Username and password are required"});
        }

        const user_id = await database.Verification(username, password);

        if (!user_id){
            return res.status(401).json({error: "incorrect username or password"});
        }

        const user = {
            user_id: user_id
        }

        req.session.user = user;
        req.session.save((err) => {
            if(err){
                console.error("Ошибка соханения сессии", err);
                return res.status(500).json({error: "Session save failed"});
            }

            console.log("Сессия сохранена:", req.session);

            return res.status(200).json({
                message: "Login successful",
                user: user
            });
        });
      
    }
     catch(error)
    {
        console.error(error);
        res.status(500).json({error: "Login failed"});
    }
});

app.post("/api/logout", async (req, res) =>{
    req.session.destroy((error) => {
        if (error){
            console.error(error);
            return res.status(500).json({error: "Cannot logout"});
        }

        res.clearCookie("connect.sid");
        return res.status(200).json({message: "Logout successful"});
    });
});

app.delete("/api/account", isAuthenticated, async (req, res) => {
    try {
        const user_id = req.session.user.user_id;

        await database.UserDelete(user_id);

        req.session.destroy((error) => {
            if (error) {
                console.error(error);
                return res.status(500).json({
                    error: "Account deleted, but session could not be destroyed"
                });
            }

            res.clearCookie("connect.sid");

            return res.status(200).json({
                message: "Account deleted successfully"
            });
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            error: "Cannot delete account"
        });
    }
});

app.get("/api/tags", isAuthenticated, async (req, res) => { // получение всех уникальных тегов
    try {
        const user_id = Number(req.session.user.user_id);

        if (!Number.isInteger(user_id) || user_id <= 0) {
            return res.status(400).json({ error: "Incorrect user ID" });
        }

        const tags = await database.GetTags(user_id);

        res.json(tags);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: "Cannot get tags" });
    }
});

app.get("/api/search", isAuthenticated, async (req, res) => {
    try {
        const user_id = Number(req.session.user.user_id);
        const query = req.query.q || "";
        const sort = req.query.sort || "updated_desc";

        let tags = [];

        if (req.query.tags) {
            tags = Array.isArray(req.query.tags) ? req.query.tags : [req.query.tags];
        }

        if (!Number.isInteger(user_id) || user_id <= 0) {
            return res.status(400).json({ error: "Incorrect user ID" });
        }

        if (typeof query !== "string" ||
            typeof sort !== "string" ||
            !tags.every(tag => typeof tag === "string")) {
            return res.status(400).json({ error: "Incorrect search parameters" });
        }

        const notes = await database.SearchNotes(
            user_id,
            query,
            tags,
            sort
        );

        res.json(notes);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: "Search failed" });
    }
});

app.post("/api/docs", isAuthenticated, async (req, res) => // POST - Create - создание документа
{
    console.log("Обработчик запущен");
    try
    {
        const { title, content } = req.body;
        const user_id  =  req.session.user.user_id;

        if(!isValidName(title)){
            return res.status(400).json({error: 'Incorrected file name' });
        }
        const tags = tagParser.ParseMarkdown(content || "");
        
        const note = await database.SaveNote(user_id, title, content, tags);

        return res.status(201).json(note);
    }
    catch(error)
    {
        if(error.code === "EEXIST")
        {
            return res.status(409).json({error: "Document already exists"});
        }
        console.error(error);
        res.status(500).json({error: "Cannot document created"});
    }
});
});

app.put("/api/docs/:id", isAuthenticated, async (req, res) => // PUT-Update- обновление документа
app.put("/api/docs/:id", isAuthenticated, async (req, res) => // PUT-Update- обновление документа
{
    try 
    {
        const user_id = req.session.user.user_id;
        const files_id = Number(req.params.id);
        const {title, content} = req.body;
    try 
    {
        const user_id = req.session.user.user_id;
        const files_id = Number(req.params.id);
        const {title, content} = req.body;

        if(!isValidName(title)){
            return res.status(400).json({error: 'Incorrected file name' });
        }

        if(!Number.isInteger(files_id) || files_id <=0){
            return res.status(400).json({error:'Incorrected file ID'});
        }
        const userNotes = await database.GetNotes(user_id);
        const existingNote = userNotes.find(n => Number(n.files_id) === files_id);

        if (!existingNote) {
            return res.status(404).json({ error: "Document is not found" });    
        }

        const tags = tagParser.ParseMarkdown(content || "");

        await database.UpdateNote(user_id, files_id, title, content, tags);

        const notes = await database.GetNotes(user_id);
        const note = notes.find(n => Number(n.files_id) === files_id);

        if (!note){
            return res.status(404).json({error: "Document is not found"});
        }

        return res.status(201).json(note);
    }
    catch(error)
    {
        if (error.code === "ENOENT"){
            return res.status(404).json({error: "Document is not found"})
        }
        console.error(error);
        res.status(500).json({error: "Cannot update document"});
    }
});
});

app.delete("/api/docs/:id", isAuthenticated, async (req,res) => // Delete - удадление документа
app.delete("/api/docs/:id", isAuthenticated, async (req,res) => // Delete - удадление документа
{
    try
    {
        const user_id = req.session.user.user_id;
        const files_id = Number(req.params.id);
    try
    {
        const user_id = req.session.user.user_id;
        const files_id = Number(req.params.id);

         if(!Number.isInteger(files_id) || files_id <=0){
            return res.status(400).json({error:'Incorrect file ID'});
        }
         if(!Number.isInteger(files_id) || files_id <=0){
            return res.status(400).json({error:'Incorrect file ID'});
        }

        const notes = await database.GetNotes(user_id);

        const note = notes.find(n => Number(n.files_id) === files_id); 

        if(!note){
            return res.status(404).json({error: "Document not found"});
        }

        await database.NoteDelete(user_id, files_id);

        return res.status(200).json({message: "Note Deleted"});
    }
    catch(error)
    {
        if (error.code == "ENOENT"){
             return res.status(404).json({error: "Document not found"});
        }
        console.error(error);
        res.status(500).json({error: "Cannot delete document"});
    }
    
});

app.get("/api/docs", isAuthenticated, async (req,res) => // Получение всех заметок в json
{
});

app.get("/api/docs", isAuthenticated, async (req,res) => // Получение всех заметок в json
{
    try 
    {
        const user_id = Number(req.session.user.user_id);
        if(!Number.isInteger(user_id) || user_id <=0){
            return res.status(400).json({error:'Incorrect user ID'});
        }
        const notes = await database.GetNotes(user_id);
        const user_id = Number(req.session.user.user_id);
        if(!Number.isInteger(user_id) || user_id <=0){
            return res.status(400).json({error:'Incorrect user ID'});
        }
        const notes = await database.GetNotes(user_id);

        res.json(notes);
        res.json(notes);
    }
    catch (error)
    catch (error)
    {
        console.error(error);
        res.status(500).json({error: "Cannot read file"});
        res.status(500).json({error: "Cannot read file"});
    }
});


app.listen(PORT,() =>{
    console.log("Server is start");
});