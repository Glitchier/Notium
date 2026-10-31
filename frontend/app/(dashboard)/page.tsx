"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { GridIcon, ListIcon, PlusIcon } from "lucide-react"
import { useState } from "react"

const notes = [
  {
    id: 1,
    title: "Ozymandias",
    text: "My name is Ozymandias, king of kings.",
    color: "bg-indigo-300",
  },
  {
    id: 2,
    title: "Shopping",
    text: "Milk, eggs, bread, butter, coffee, rice, apples.",
    color: "bg-teal-300",
  },
  { id: 3, title: "Ideas", text: "Short one.", color: "bg-rose-300" },
  {
    id: 4,
    title: "Long note",
    text: "Nothing beside remains. Round the decay of that colossal wreck, boundless and bare the lone and level sands stretch far away.",
    color: "bg-amber-300",
  },
  {
    id: 5,
    title: "Todo",
    text: "Finish breadcrumb. Build grid.",
    color: "bg-orange-300",
  },
]

const Overview = () => {
  const [noteSearch, setNoteSearch] = useState<string | null>(null)

  return (
    <Tabs defaultValue="grid" className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">All Notes</h1>
        <p className="text-sm text-muted-foreground">
          Browse, organize, and manage all your notes in one place. Capture your
          ideas, revisit important thoughts, and use AI to find insights faster.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Input
          value={noteSearch ?? ""}
          onChange={(e) => setNoteSearch(e.target.value)}
          className="max-w-sm"
          placeholder="Search notes..."
        />
        <div className="flex flex-wrap items-center gap-4">
          <TabsList defaultValue="grid">
            <TabsTrigger value="grid">
              <GridIcon />
            </TabsTrigger>
            <TabsTrigger value="list">
              <ListIcon />
            </TabsTrigger>
          </TabsList>

          <Button>
            <PlusIcon />
            Add Note
          </Button>
        </div>
      </div>
      <TabsContent value="grid">
        <div className="columns-1 space-y-4 sm:columns-2 lg:columns-3 xl:columns-4">
          {notes.map((items, i) => (
            <Card
              key={i}
              className={`cursor-pointer gap-2 transition-all duration-200 hover:shadow-md hover:ring-2 hover:ring-primary/30`}
            >
              <CardHeader className="text-xl font-semibold">
                {items.title}
              </CardHeader>
              <CardContent>{items.text}</CardContent>
            </Card>
          ))}
        </div>
      </TabsContent>
      <TabsContent value="list">
        <div className="overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Title</TableHead>
                <TableHead>Text</TableHead>
                <TableHead>Color</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {notes.map((items, i) => (
                <TableRow key={i}>
                  <TableCell>{items.title}</TableCell>
                  <TableCell>{items.text}</TableCell>
                  <TableCell className="flex items-center">
                    <div
                      className={`${items.color} mr-2 h-4 w-4 shrink-0 rounded-full border shadow`}
                    ></div>
                    {items.color}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>
    </Tabs>
  )
}

export default Overview
