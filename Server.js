'use strict';
const express = require("express");
const { marked } = require("marked");

const database = require("./database");
const { TagParser } = require("./tagParser");

const app = express();
const tagParser = new TagParser();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({extended: true}));

function isValidName (name)
{
    return /^[a-zA-Z0-9_-]+$/.test(name);
}

app.get("/api/docs", async (req,res) => // Получение всех заметок в json
{
    try 
    {
        const user_id = Number(req.query.user_id);
        if(!Number.isInteger(user_id) || user_id <=0){
            return res.status(400).json({error:'Incorrect user ID'});
        }
        const notes = await database.GetNotes(user_id);

        res.json(notes);
    }
    catch (error)
    {
        console.error(error);
        res.status(500).json({error: "Cannot read file"});
    }
});

app.get("/api/tags", async (req, res) => { // получение всех уникальных тегов
    try {
        const user_id = Number(req.query.user_id);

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

app.get("/api/search", async (req, res) => {
    try {
        const user_id = Number(req.query.user_id);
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

app.post("/api/docs",async (req, res) => // POST - Create - создание документа
{
    try
    {
        const { user_id, title, content } = req.body;

        if(!isValidName(title)){
            return res.status(400).json({error: 'Incorrected file name' });
        }
        const tags = tagParser.ParseMarkdown(content);
        
        const file_id = await database.SaveNote(user_id, title, content, tags);

        res.status(201).json({
            message: 'Note is created',
            files_id: file_id
        });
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
})

app.put("/api/docs/:id", async (req, res) => // PUT-Update- обновление документа
{
    try 
    {
        const files_id = Number(req.params.id);
        const {title, content} = req.body;

        if(!isValidName(title)){
            res.status(400).json({error: 'Incorrected file name' });
        }

        if(!Number.isInteger(files_id) || files_id <=0){
            return res.status(400).json({error:'Incorrected file ID'});
        }
        
        const tags = tagParser.ParseMarkdown(content);

        await database.UpdateNote(files_id, title, content, tags);

        res.json({message: 'Notes is update'});
    }
    catch(error)
    {
        if (error.code === "ENOENT"){
            return res.status(404).json({error: "Document is not found"})
        }
        console.error(error);
        res.status(500).json({error: "Cannot update document"});
    }
})

app.delete("/api/docs/:id", async (req,res) => // Delete - удадление документа
{
    try
    {
        const files_id = Number(req.params.id);

         if(!Number.isInteger(files_id) || files_id <=0){
            return res.status(400).json({error:'Incorrect file ID'});
        }

        await database.NoteDelete(files_id);
    }
    catch(error)
    {
        if (error.code == "ENOENT"){
             return res.status(404).json({error: "Document not found"});
        }
        console.error(error);
        res.status(500).json({error: "Cannot delete document"});
    }
    
})
app.listen(PORT,() =>{
    console.log("Server is start");
});

