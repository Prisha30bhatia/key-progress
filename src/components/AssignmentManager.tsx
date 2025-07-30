import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Music, Plus, Calendar, User, Users, Trash2, Check, Edit, Save, X } from "lucide-react";

interface Assignment {
  id: string;
  piece_title: string;
  piece_composer: string;
  piece_description: string;
  difficulty_level: string;
  due_date: string;
  student_id: string | null;
  assigned_at: string;
  completed_at: string | null;
  notes: string;
}

interface Student {
  student_id: string;
  profiles: {
    full_name: string;
    email: string;
  };
}

interface AssignmentManagerProps {
  classId: string;
  className: string;
}

export const AssignmentManager = ({ classId, className }: AssignmentManagerProps) => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingAssignment, setEditingAssignment] = useState<string | null>(null);
  const { toast } = useToast();

  // Form states
  const [pieceTitle, setPieceTitle] = useState("");
  const [pieceComposer, setPieceComposer] = useState("");
  const [pieceDescription, setPieceDescription] = useState("");
  const [difficultyLevel, setDifficultyLevel] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<string>("all");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);
  
  // Edit form states
  const [editData, setEditData] = useState<Assignment | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    loadAssignments();
    loadStudents();
  }, [classId]);

  const loadAssignments = async () => {
    try {
      const { data, error } = await supabase
        .from('assignments')
        .select('*')
        .eq('class_id', classId)
        .order('assigned_at', { ascending: false });

      if (error) throw error;
      setAssignments(data || []);
    } catch (error: any) {
      toast({
        title: "Error loading assignments",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      // First get student IDs from student_classes
      const { data: studentClasses, error: studentClassesError } = await supabase
        .from('student_classes')
        .select('student_id')
        .eq('class_id', classId);

      if (studentClassesError) throw studentClassesError;

      if (!studentClasses || studentClasses.length === 0) {
        setStudents([]);
        return;
      }

      // Then get profiles for those students
      const studentIds = studentClasses.map(sc => sc.student_id);
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', studentIds);

      if (profilesError) throw profilesError;

      // Combine the data
      const studentsData = studentClasses.map(sc => ({
        student_id: sc.student_id,
        profiles: profiles?.find(p => p.user_id === sc.student_id) || { full_name: '', email: '' }
      }));

      setStudents(studentsData);
    } catch (error: any) {
      toast({
        title: "Error loading students",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleCreateAssignment = async () => {
    if (!pieceTitle.trim()) {
      toast({
        title: "Title required",
        description: "Please enter a piece title",
        variant: "destructive",
      });
      return;
    }

    setCreating(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const assignmentData = {
        class_id: classId,
        teacher_id: user.id,
        student_id: selectedStudent === "all" ? null : selectedStudent,
        piece_title: pieceTitle.trim(),
        piece_composer: pieceComposer.trim(),
        piece_description: pieceDescription.trim(),
        difficulty_level: difficultyLevel || null,
        due_date: dueDate || null,
        notes: notes.trim(),
      };

      const { error } = await supabase
        .from('assignments')
        .insert(assignmentData);

      if (error) throw error;

      toast({
        title: "Assignment created",
        description: "The piece has been assigned successfully",
      });

      // Reset form
      setPieceTitle("");
      setPieceComposer("");
      setPieceDescription("");
      setDifficultyLevel("");
      setDueDate("");
      setSelectedStudent("all");
      setNotes("");
      setShowCreateForm(false);
      loadAssignments();
    } catch (error: any) {
      toast({
        title: "Error creating assignment",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleEditAssignment = (assignment: Assignment) => {
    setEditData({ ...assignment });
    setEditingAssignment(assignment.id);
  };

  const handleUpdateAssignment = async () => {
    if (!editData) return;

    setUpdating(true);

    try {
      const updateData = {
        piece_title: editData.piece_title.trim(),
        piece_composer: editData.piece_composer?.trim() || null,
        piece_description: editData.piece_description?.trim() || null,
        difficulty_level: editData.difficulty_level || null,
        due_date: editData.due_date || null,
        notes: editData.notes?.trim() || null,
        student_id: editData.student_id,
      };

      const { error } = await supabase
        .from('assignments')
        .update(updateData)
        .eq('id', editData.id);

      if (error) throw error;

      toast({
        title: "Assignment updated",
        description: "The assignment has been saved successfully",
      });

      setEditingAssignment(null);
      setEditData(null);
      loadAssignments();
    } catch (error: any) {
      toast({
        title: "Error updating assignment",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingAssignment(null);
    setEditData(null);
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    try {
      const { error } = await supabase
        .from('assignments')
        .delete()
        .eq('id', assignmentId);

      if (error) throw error;

      toast({
        title: "Assignment deleted",
        description: "The assignment has been removed",
      });

      loadAssignments();
    } catch (error: any) {
      toast({
        title: "Error deleting assignment",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getStudentName = (studentId: string | null) => {
    if (!studentId) return "All Students";
    const student = students.find(s => s.student_id === studentId);
    return student?.profiles?.full_name || "Unknown Student";
  };

  const getDifficultyColor = (level: string) => {
    switch (level) {
      case 'Beginner': return 'bg-green-100 text-green-800';
      case 'Intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'Advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <Music className="h-8 w-8 text-music-primary mx-auto mb-2 animate-pulse" />
            <p>Loading assignments...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Music className="h-5 w-5" />
            Piece Assignments - {className}
          </CardTitle>
          <Button onClick={() => setShowCreateForm(!showCreateForm)} className="gap-2">
            <Plus className="h-4 w-4" />
            Assign Piece
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {showCreateForm && (
          <div className="border rounded-lg p-4 space-y-4 bg-muted/50">
            <h3 className="font-semibold">Create New Assignment</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Piece Title *</label>
                <Input
                  placeholder="Enter piece title"
                  value={pieceTitle}
                  onChange={(e) => setPieceTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Composer</label>
                <Input
                  placeholder="Enter composer name"
                  value={pieceComposer}
                  onChange={(e) => setPieceComposer(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Difficulty Level</label>
                <Select value={difficultyLevel} onValueChange={setDifficultyLevel}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select difficulty" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Beginner">Beginner</SelectItem>
                    <SelectItem value="Intermediate">Intermediate</SelectItem>
                    <SelectItem value="Advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">Due Date</label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Assign To</label>
              <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Students</SelectItem>
                  {students.map((student) => (
                    <SelectItem key={student.student_id} value={student.student_id}>
                      {student.profiles?.full_name || student.profiles?.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <Textarea
                placeholder="Enter piece description or practice notes"
                value={pieceDescription}
                onChange={(e) => setPieceDescription(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Teacher Notes</label>
              <Textarea
                placeholder="Add any additional notes for the student"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreateAssignment} disabled={creating}>
                {creating ? "Creating..." : "Create Assignment"}
              </Button>
              <Button variant="outline" onClick={() => setShowCreateForm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {assignments.length === 0 ? (
          <div className="text-center py-8">
            <Music className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No assignments created yet</p>
            <p className="text-sm text-muted-foreground">Click "Assign Piece" to create your first assignment</p>
          </div>
        ) : (
          <div className="space-y-4">
            {assignments.map((assignment) => (
              <Card key={assignment.id} className="border-l-4 border-l-music-primary">
                <CardContent className="p-4">
                  {editingAssignment === assignment.id ? (
                    // Edit mode
                    <div className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium">Piece Title *</label>
                          <Input
                            value={editData?.piece_title || ""}
                            onChange={(e) => setEditData(prev => prev ? {...prev, piece_title: e.target.value} : null)}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Composer</label>
                          <Input
                            value={editData?.piece_composer || ""}
                            onChange={(e) => setEditData(prev => prev ? {...prev, piece_composer: e.target.value} : null)}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Difficulty Level</label>
                          <Select 
                            value={editData?.difficulty_level || ""} 
                            onValueChange={(value) => setEditData(prev => prev ? {...prev, difficulty_level: value} : null)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select difficulty" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Beginner">Beginner</SelectItem>
                              <SelectItem value="Intermediate">Intermediate</SelectItem>
                              <SelectItem value="Advanced">Advanced</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Due Date</label>
                          <Input
                            type="date"
                            value={editData?.due_date || ""}
                            onChange={(e) => setEditData(prev => prev ? {...prev, due_date: e.target.value} : null)}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Assign To</label>
                        <Select 
                          value={editData?.student_id || "all"} 
                          onValueChange={(value) => setEditData(prev => prev ? {...prev, student_id: value === "all" ? null : value} : null)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Students</SelectItem>
                            {students.map((student) => (
                              <SelectItem key={student.student_id} value={student.student_id}>
                                {student.profiles?.full_name || student.profiles?.email}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Description</label>
                        <Textarea
                          value={editData?.piece_description || ""}
                          onChange={(e) => setEditData(prev => prev ? {...prev, piece_description: e.target.value} : null)}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Teacher Notes</label>
                        <Textarea
                          value={editData?.notes || ""}
                          onChange={(e) => setEditData(prev => prev ? {...prev, notes: e.target.value} : null)}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={handleUpdateAssignment} disabled={updating}>
                          <Save className="h-3 w-3 mr-1" />
                          {updating ? "Saving..." : "Save Changes"}
                        </Button>
                        <Button variant="outline" onClick={handleCancelEdit}>
                          <X className="h-3 w-3 mr-1" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    // View mode
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold">{assignment.piece_title}</h3>
                          {assignment.difficulty_level && (
                            <Badge className={getDifficultyColor(assignment.difficulty_level)}>
                              {assignment.difficulty_level}
                            </Badge>
                          )}
                          {assignment.completed_at && (
                            <Badge variant="outline" className="text-green-600 border-green-600">
                              <Check className="h-3 w-3 mr-1" />
                              Completed
                            </Badge>
                          )}
                        </div>
                        {assignment.piece_composer && (
                          <p className="text-sm text-muted-foreground">by {assignment.piece_composer}</p>
                        )}
                        {assignment.piece_description && (
                          <p className="text-sm mt-1">{assignment.piece_description}</p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            {assignment.student_id ? <User className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                            {getStudentName(assignment.student_id)}
                          </span>
                          {assignment.due_date && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Due: {new Date(assignment.due_date).toLocaleDateString()}
                            </span>
                          )}
                          <span>
                            Assigned: {new Date(assignment.assigned_at).toLocaleDateString()}
                          </span>
                        </div>
                        {assignment.notes && (
                          <div className="mt-2 p-2 bg-muted rounded text-sm">
                            <span className="font-medium">Notes: </span>
                            {assignment.notes}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditAssignment(assignment)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteAssignment(assignment.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};