import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  Radio,
  RadioGroup,
  TextField,
  useMediaQuery
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import React, { useEffect, useState } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: Record<string, any>) => void;
  initialData?: Record<string, any>;
  fields: { name: string; label: string; type: string; options?: string[] }[]; // Add `options` for radio inputs
  title?: string;
}

const ReusableModal: React.FC<ModalProps> = ({
  open,
  onClose,
  onSubmit,
  initialData = {},
  fields,
  title = "User details",
}) => {
  const [formData, setFormData] = useState<Record<string, any>>(initialData);

  const theme = useTheme();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down("sm"));

  useEffect(() => {
    setFormData(initialData);
  }, [initialData]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    fieldType?: string
  ) => {
    const { name, value, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: fieldType === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = () => {
    onSubmit(formData);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ px: 3, pt: 2.5, pb: 1, fontWeight: 700 }}>
        {title}
      </DialogTitle>
      <DialogContent dividers sx={{ px: 3, py: 2 }}>
        <Grid container spacing={isSmallScreen ? 2 : 3}>
          {fields.map((field) => (
            <Grid key={field.name} size={{ xs: 12, sm: 6 }}>
              {field.type === "checkbox" ? (
                <FormControlLabel
                  control={
                    <Checkbox
                      name={field.name}
                      checked={!!formData[field.name]}
                      onChange={(e) => handleChange(e, "checkbox")}
                    />
                  }
                  label={field.label}
                />
              ) : field.type === "radio" ? (
                <RadioGroup
                  name={field.name}
                  value={formData[field.name] || ""}
                  onChange={handleChange}
                >
                  {field.options?.map((option) => (
                    <FormControlLabel
                      key={option}
                      value={option}
                      control={<Radio />}
                      label={option}
                    />
                  ))}
                </RadioGroup>
              ) : (
                <TextField
                  fullWidth
                  name={field.name}
                  label={field.label}
                  type={field.type}
                  value={formData[field.name] || ""}
                  onChange={handleChange}
                  multiline={field.type === "textarea"}
                  rows={field.type === "textarea" ? 4 : 1}
                />
              )}
            </Grid>
          ))}
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          onClick={onClose}
          color="secondary"
          variant="outlined"
          sx={{ textTransform: "none" }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          color="primary"
          variant="contained"
          sx={{ textTransform: "none" }}
        >
          Submit
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ReusableModal;
